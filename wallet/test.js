import assert from 'node:assert/strict';
import { ethers } from 'ethers';
import { TronWeb } from 'tronweb';
import { CHAINS, openSecret, parseAmount, checkRecipient, balances, evmProvider, checkTron } from './core.js';

// Public test phrase with published addresses for the standard derivation paths.
const phrase = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const { addresses, keys } = openSecret(phrase);
console.log('derived', addresses);
assert.equal(addresses.evm, '0x9858EfFD232B4033E47d90003D41EC34EcaEda94');
assert.equal(addresses.tron, 'TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdH');
assert.equal(addresses.solana, 'HAgk14JpMQLgt6rVgv7cBQFJWFto5Dqxi472uT3DKpqk');
assert.equal(openSecret(keys.evm).addresses.evm, addresses.evm);
assert.equal(openSecret(ethers.encodeBase58(keys.solana.secretKey)).addresses.solana, addresses.solana);
assert.throws(() => openSecret('hello'));
assert.throws(() => openSecret(phrase.replace('about', 'abandon')));
assert.equal(parseAmount('ethereum', true, '1.5'), 1500000n);
assert.equal(parseAmount('bsc', true, '1'), 10n ** 18n);
assert.throws(() => parseAmount('tron', true, '1.0000001'));
assert.throws(() => parseAmount('solana', false, '-1'));
assert.throws(() => checkRecipient('ethereum', addresses.tron));
assert.throws(() => checkRecipient('tron', addresses.evm));
console.log('Key import and input checks passed');

// Live read-only checks: every token address must report the expected symbol and decimals.
const abi = ['function symbol() view returns (string)', 'function decimals() view returns (uint8)'];
for (const [key, chain] of Object.entries(CHAINS)) {
  if (chain.kind !== 'evm') continue;
  const contract = new ethers.Contract(chain.token[1], abi, evmProvider(chain));
  const symbol = await contract.symbol();
  assert.ok(symbol.replace('₮', 'T').startsWith(chain.token[0].slice(0, 3)), `${key} ${symbol}`);
  assert.equal(Number(await contract.decimals()), chain.token[2], key);
  console.log('token ok', key, symbol);
}
for (const key of Object.keys(CHAINS)) {
  try { console.log('balances', key, await balances(key, addresses)); }
  catch (error) { console.log('WARNING balances unavailable', key, error.shortMessage || error.message); }
}

// A Tron transaction built by the server must pass the check, and a changed request must not.
const tron = new TronWeb({ fullHost: CHAINS.tron.rpc });
const token = CHAINS.tron.token[1];
const owner = token;
const built = await tron.transactionBuilder.triggerSmartContract(token, 'transfer(address,uint256)', { feeLimit: 50_000_000 },
  [{ type: 'address', value: addresses.tron }, { type: 'uint256', value: '1000000' }], owner);
checkTron(built.transaction, { owner, target: addresses.tron, units: 1000000n, token });
assert.throws(() => checkTron(built.transaction, { owner, target: addresses.tron, units: 2000000n, token }));
assert.throws(() => checkTron(built.transaction, { owner, target: token, units: 1000000n, token }));
console.log('Tron transaction check passed');
process.exit(0);

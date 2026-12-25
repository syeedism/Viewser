// Key handling and transactions. No page code here, so it can be tested with Node.
import { ethers } from 'ethers';
import { TronWeb, utils as tronUtils } from 'tronweb';
import { Connection, Keypair, PublicKey, SystemProgram, Transaction, LAMPORTS_PER_SOL } from '@solana/web3.js';
import {
  getAssociatedTokenAddressSync, createAssociatedTokenAccountIdempotentInstruction, createTransferCheckedInstruction,
} from '@solana/spl-token';

export const CHAINS = {
  ethereum: { name: 'Ethereum', kind: 'evm', id: 1, rpc: 'https://ethereum-rpc.publicnode.com', coin: 'ETH',
    token: ['USDT', '0xdAC17F958D2ee523a2206206994597C13D831ec7', 6] },
  bsc: { name: 'BNB Chain', kind: 'evm', id: 56, rpc: 'https://bsc-rpc.publicnode.com', coin: 'BNB',
    token: ['USDT', '0x55d398326f99059fF775485246999027B3197955', 18] },
  polygon: { name: 'Polygon', kind: 'evm', id: 137, rpc: 'https://polygon-bor-rpc.publicnode.com', coin: 'POL',
    token: ['USDT', '0xc2132D05D31c914a87C6611C10748AEb04B58e8F', 6] },
  arbitrum: { name: 'Arbitrum', kind: 'evm', id: 42161, rpc: 'https://arbitrum-one-rpc.publicnode.com', coin: 'ETH',
    token: ['USDT', '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9', 6] },
  base: { name: 'Base', kind: 'evm', id: 8453, rpc: 'https://base-rpc.publicnode.com', coin: 'ETH',
    token: ['USDC', '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', 6] },
  tron: { name: 'Tron', kind: 'tron', rpc: 'https://api.trongrid.io', coin: 'TRX',
    token: ['USDT', 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', 6] },
  solana: { name: 'Solana', kind: 'solana', rpc: 'https://solana-rpc.publicnode.com', coin: 'SOL',
    token: ['USDT', 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', 6] },
};

// SLIP-0010 derivation for ed25519 (Solana). Every level is hardened.
function deriveEd25519(seed, path) {
  let node = ethers.getBytes(ethers.computeHmac('sha512', ethers.toUtf8Bytes('ed25519 seed'), seed));
  for (const part of path) {
    const index = ethers.getBytes(ethers.toBeHex(0x80000000 + part, 4));
    const data = ethers.concat([new Uint8Array([0]), node.slice(0, 32), index]);
    node = ethers.getBytes(ethers.computeHmac('sha512', node.slice(32), data));
  }
  return node.slice(0, 32);
}

/** Accepts a 12-24 word secret phrase, an EVM/Tron hex private key, or a Solana base58 secret key. */
export function openSecret(input) {
  const secret = input.trim();
  const keys = { evm: null, tron: null, solana: null };
  if (secret.split(/\s+/).length >= 12) {
    const phrase = secret.toLowerCase().split(/\s+/).join(' ');
    const mnemonic = ethers.Mnemonic.fromPhrase(phrase);
    const at = (path) => ethers.HDNodeWallet.fromMnemonic(mnemonic, path).privateKey;
    keys.evm = at("m/44'/60'/0'/0/0");
    keys.tron = at("m/44'/195'/0'/0/0").slice(2);
    keys.solana = Keypair.fromSeed(deriveEd25519(mnemonic.computeSeed(), [44, 501, 0, 0]));
  } else if (/^(0x)?[0-9a-fA-F]{64}$/.test(secret)) {
    keys.evm = '0x' + secret.replace(/^0x/, '');
    keys.tron = secret.replace(/^0x/, '');
  } else {
    let bytes;
    try { bytes = ethers.getBytes(ethers.toBeHex(ethers.decodeBase58(secret), 64)); } catch { /* reported below */ }
    if (!bytes || secret.length < 80) throw new Error('Not a secret phrase or private key');
    keys.solana = Keypair.fromSecretKey(bytes);
  }
  const addresses = {
    evm: keys.evm && new ethers.Wallet(keys.evm).address,
    tron: keys.tron && TronWeb.address.fromPrivateKey(keys.tron),
    solana: keys.solana && keys.solana.publicKey.toBase58(),
  };
  return { keys, addresses };
}

const erc20 = ['function balanceOf(address) view returns (uint256)', 'function transfer(address,uint256)'];

export const evmProvider = (chain) => new ethers.JsonRpcProvider(chain.rpc, chain.id, { staticNetwork: true });
const tronClient = (chain, owner) => {
  const tron = new TronWeb({ fullHost: chain.rpc });
  if (owner) tron.setAddress(owner);
  return tron;
};

export async function balances(chainKey, addresses) {
  const chain = CHAINS[chainKey];
  const owner = addresses[chain.kind];
  const [, token, decimals] = chain.token;
  if (chain.kind === 'evm') {
    const provider = evmProvider(chain);
    const [coin, units] = await Promise.all([provider.getBalance(owner), new ethers.Contract(token, erc20, provider).balanceOf(owner)]);
    return [ethers.formatEther(coin), ethers.formatUnits(units, decimals)];
  }
  if (chain.kind === 'tron') {
    const tron = tronClient(chain, owner);
    const [coin, call] = await Promise.all([
      tron.trx.getBalance(owner),
      tron.transactionBuilder.triggerConstantContract(token, 'balanceOf(address)', {}, [{ type: 'address', value: owner }], owner),
    ]);
    return [ethers.formatUnits(coin, 6), ethers.formatUnits(BigInt('0x' + call.constant_result[0]), decimals)];
  }
  const connection = new Connection(chain.rpc, 'confirmed');
  const key = new PublicKey(owner);
  const coin = await connection.getBalance(key);
  // The free endpoint refuses token searches, so read the standard token account, which is also the one send() uses.
  const info = await connection.getAccountInfo(getAssociatedTokenAddressSync(new PublicKey(token), key));
  // A token account stores its amount as 8 little-endian bytes after the mint and owner.
  const units = info ? info.data.readBigUInt64LE(64) : 0n;
  return [ethers.formatUnits(coin, 9), ethers.formatUnits(units, decimals)];
}

export function checkRecipient(chainKey, to) {
  const kind = CHAINS[chainKey].kind;
  if (kind === 'evm' && ethers.isAddress(to)) return ethers.getAddress(to);
  if (kind === 'tron' && /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(to) && TronWeb.isAddress(to)) return to;
  if (kind === 'solana') {
    try { if (PublicKey.isOnCurve(new PublicKey(to).toBytes())) return to; } catch { /* reported below */ }
  }
  throw new Error(`That is not a ${CHAINS[chainKey].name} wallet address`);
}

export function parseAmount(chainKey, useToken, amount) {
  const chain = CHAINS[chainKey];
  const decimals = useToken ? chain.token[2] : { evm: 18, tron: 6, solana: 9 }[chain.kind];
  if (!/^\d+(\.\d+)?$/.test(amount)) throw new Error('Enter the amount as a number, such as 12.5');
  if ((amount.split('.')[1] || '').length > decimals) throw new Error(`At most ${decimals} decimal places`);
  const units = ethers.parseUnits(amount, decimals);
  if (units <= 0n) throw new Error('The amount must be more than zero');
  return units;
}

/** Builds a transfer. Returns a fee note to show the user and a send() that signs and broadcasts. */
export async function prepare(chainKey, keys, addresses, { to, amount, useToken }) {
  const chain = CHAINS[chainKey];
  if (!keys[chain.kind]) throw new Error(`This key has no ${chain.name} account`);
  const target = checkRecipient(chainKey, to);
  const units = parseAmount(chainKey, useToken, amount);
  const [, token, decimals] = chain.token;

  if (chain.kind === 'evm') {
    const provider = evmProvider(chain);
    const wallet = new ethers.Wallet(keys.evm, provider);
    const request = useToken
      ? await new ethers.Contract(token, erc20, wallet).transfer.populateTransaction(target, units)
      : { to: target, value: units };
    const filled = await wallet.populateTransaction(request); // also fails early if funds are short
    const fee = BigInt(filled.gasLimit) * BigInt(filled.maxFeePerGas ?? filled.gasPrice);
    return { to: target, fee: `up to ${ethers.formatEther(fee)} ${chain.coin}`,
      send: async () => (await wallet.sendTransaction(filled)).hash };
  }

  if (chain.kind === 'tron') {
    const owner = addresses.tron;
    const tron = tronClient(chain, owner);
    let tx;
    if (useToken) {
      const built = await tron.transactionBuilder.triggerSmartContract(token, 'transfer(address,uint256)',
        { feeLimit: 50_000_000 }, [{ type: 'address', value: target }, { type: 'uint256', value: units.toString() }], owner);
      tx = built.transaction;
    } else {
      tx = await tron.transactionBuilder.sendTrx(target, Number(units), owner);
    }
    checkTron(tx, { owner, target, units, token: useToken ? token : null });
    return { to: target, fee: useToken ? 'network fee in TRX, at most 50 TRX' : 'a small network fee in TRX',
      send: async () => {
        const signed = await tron.trx.sign(tx, keys.tron);
        const result = await tron.trx.sendRawTransaction(signed);
        if (!result.result) throw new Error('Tron rejected it: ' + (result.code || 'unknown reason'));
        return result.txid || signed.txID;
      } };
  }

  const connection = new Connection(chain.rpc, 'confirmed');
  const from = keys.solana.publicKey;
  const recipient = new PublicKey(target);
  const transaction = new Transaction();
  if (useToken) {
    const mint = new PublicKey(token);
    const source = getAssociatedTokenAddressSync(mint, from);
    const destination = getAssociatedTokenAddressSync(mint, recipient);
    transaction.add(
      createAssociatedTokenAccountIdempotentInstruction(from, destination, recipient, mint),
      createTransferCheckedInstruction(source, mint, destination, from, units, decimals),
    );
  } else {
    transaction.add(SystemProgram.transfer({ fromPubkey: from, toPubkey: recipient, lamports: units }));
  }
  const latest = await connection.getLatestBlockhash();
  transaction.recentBlockhash = latest.blockhash;
  transaction.feePayer = from;
  const simulation = await connection.simulateTransaction(transaction);
  if (simulation.value.err) throw new Error('This would fail on Solana. Check your balance and SOL for fees.');
  return { to: target, fee: useToken ? 'a small fee in SOL, plus account rent if the recipient has no USDT account' : 'a small fee in SOL',
    send: async () => {
      transaction.sign(keys.solana);
      return connection.sendRawTransaction(transaction.serialize());
    } };
}

// The Tron server builds the transaction, so confirm it matches what was asked before signing.
export function checkTron(tx, { owner, target, units, token }) {
  const fail = () => { throw new Error('The Tron server returned a different transaction. Nothing was sent.'); };
  if (!tx?.raw_data?.contract || tx.raw_data.contract.length !== 1) fail();
  if (!tronUtils.transaction.txCheck(tx)) fail();
  const { type, parameter } = tx.raw_data.contract[0];
  const value = parameter.value;
  const hex = (address) => TronWeb.address.toHex(address).toLowerCase();
  if (value.owner_address.toLowerCase() !== hex(owner)) fail();
  if (token) {
    const data = 'a9059cbb' + hex(target).slice(2).padStart(64, '0') + units.toString(16).padStart(64, '0');
    if (type !== 'TriggerSmartContract' || value.contract_address.toLowerCase() !== hex(token)) fail();
    if (value.data.toLowerCase() !== data || value.call_value || value.call_token_value) fail();
    if (tx.raw_data.fee_limit > 50_000_000) fail();
  } else if (type !== 'TransferContract' || value.to_address.toLowerCase() !== hex(target) || BigInt(value.amount) !== units) {
    fail();
  }
}

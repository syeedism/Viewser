import { CHAINS, openSecret, balances, prepare } from './core.js';

const $ = (id) => document.getElementById(id);
const STORE = 'aegis-vault';
let open = null;

const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const unb64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function aesKey(password, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, base,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function saveVault(secret, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(password, salt), new TextEncoder().encode(secret));
  localStorage.setItem(STORE, JSON.stringify({ salt: b64(salt), iv: b64(iv), data: b64(data) }));
}

async function readVault(password) {
  const vault = JSON.parse(localStorage.getItem(STORE));
  const key = await aesKey(password, unb64(vault.salt));
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(vault.iv) }, key, unb64(vault.data));
  return new TextDecoder().decode(plain);
}

const say = (text) => { $('status').textContent = text; };

function show(section) {
  for (const id of ['import', 'unlock', 'main']) $(id).hidden = id !== section;
  $('remove').hidden = section === 'import';
}

async function refresh() {
  const key = $('chain').value;
  const chain = CHAINS[key];
  const address = open.addresses[chain.kind];
  $('address').textContent = address || 'This key has no account on this network';
  $('coin').textContent = chain.coin;
  $('token').textContent = chain.token[0];
  $('asset').options[0].textContent = chain.coin;
  $('asset').options[1].textContent = chain.token[0];
  $('coinBalance').textContent = $('tokenBalance').textContent = address ? '…' : '—';
  if (!address) return;
  try {
    const [coin, token] = await balances(key, open.addresses);
    if ($('chain').value !== key) return;
    $('coinBalance').textContent = coin;
    $('tokenBalance').textContent = token;
  } catch (error) {
    if ($('chain').value === key) $('coinBalance').textContent = $('tokenBalance').textContent = 'unavailable';
  }
}

function enter(secret) {
  open = openSecret(secret);
  show('main');
  say('');
  refresh();
}

function guard(button, action) {
  $(button).addEventListener('click', async () => {
    $(button).disabled = true;
    try { await action(); } catch (error) { say(error.shortMessage || error.message); }
    $(button).disabled = false;
  });
}

for (const [key, chain] of Object.entries(CHAINS)) $('chain').add(new Option(chain.name, key));

guard('save', async () => {
  const secret = $('secret').value;
  const password = $('password').value;
  openSecret(secret); // rejects a bad key before anything is stored
  if (password.length < 8) throw new Error('Use a password of at least 8 characters');
  if (password !== $('password2').value) throw new Error('The passwords do not match');
  say('Encrypting…');
  await saveVault(secret.trim(), password);
  $('secret').value = $('password').value = $('password2').value = '';
  enter(secret);
});

guard('unlockButton', async () => {
  say('Unlocking…');
  let secret;
  try { secret = await readVault($('unlockPassword').value); } catch { throw new Error('Wrong password'); }
  $('unlockPassword').value = '';
  enter(secret);
});

guard('remove', async () => {
  if (!confirm('Remove this wallet from the phone? Without your own copy of the key, the funds are lost.')) return;
  localStorage.removeItem(STORE);
  open = null;
  show('import');
  say('Wallet removed');
});

guard('send', async () => {
  const key = $('chain').value;
  const useToken = $('asset').value === 'token';
  const symbol = useToken ? CHAINS[key].token[0] : CHAINS[key].coin;
  const amount = $('amount').value.trim();
  say('Checking…');
  const transfer = await prepare(key, open.keys, open.addresses, { to: $('to').value.trim(), amount, useToken });
  if (!confirm(`Send ${amount} ${symbol} on ${CHAINS[key].name}\n\nTo: ${transfer.to}\n\nFee: ${transfer.fee}\n\nThis cannot be undone.`)) {
    return say('Cancelled');
  }
  say('Sending…');
  const hash = await transfer.send();
  $('amount').value = '';
  say('Sent. Transaction: ' + hash);
});

$('chain').addEventListener('change', refresh);
$('refresh').addEventListener('click', refresh);
$('copy').addEventListener('click', () => navigator.clipboard.writeText($('address').textContent).then(() => say('Address copied')));
show(localStorage.getItem(STORE) ? 'unlock' : 'import');

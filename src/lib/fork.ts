import { canonicalJson } from './cid.ts';

export const forkLimits = { author: 60, wording: 2000, source: 400 } as const;

export type ForkEdit = {
  parent: string;
  passage: number;
  wording: string;
  author: string;
  source: string;
};

type SignedRecord = ForkEdit & { format: 'infinipedia-fork-v1'; publicKey: string };

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

function encode(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

function decode(encoded: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(encoded)) throw new Error('Invalid link encoding.');
  const bytes = Uint8Array.from(atob(encoded.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0));
  if (encode(bytes) !== encoded) throw new Error('Invalid link encoding.');
  return bytes;
}

export function validSource(value: string) {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isText(value: unknown, max: number) {
  return typeof value === 'string' && value.length > 0 && value.length <= max && value === value.trim() && !/[\r\n]/.test(value);
}

function validate(record: SignedRecord, parent: string, passage: number) {
  if (
    record?.format !== 'infinipedia-fork-v1' ||
    record.parent !== parent ||
    record.passage !== passage ||
    !isText(record.author, forkLimits.author) ||
    !isText(record.wording, forkLimits.wording) ||
    !isText(record.source, forkLimits.source) ||
    !validSource(record.source) ||
    typeof record.publicKey !== 'string' ||
    record.publicKey.length !== 43
  )
    throw new Error('This edit does not match the proposal or contains invalid fields.');
}

// Structured cloning keeps the private key non-extractable. The read/write transaction also gives
// two tabs signing their first edits the same identity.
async function signingKey(): Promise<CryptoKeyPair> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('infinipedia-signing', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('keys');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    const read = db.transaction('keys').objectStore('keys').get('author');
    const existing = await new Promise<CryptoKeyPair | undefined>((resolve, reject) => {
      read.onsuccess = () => resolve(read.result);
      read.onerror = () => reject(read.error);
    });
    if (existing) return existing;
    const generated = (await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify'])) as CryptoKeyPair;
    return await new Promise<CryptoKeyPair>((resolve, reject) => {
      const transaction = db.transaction('keys', 'readwrite');
      const keys = transaction.objectStore('keys');
      const check = keys.get('author');
      let pair = generated;
      check.onsuccess = () => {
        if (check.result) pair = check.result;
        else keys.add(generated, 'author');
      };
      transaction.oncomplete = () => resolve(pair);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export async function signFork(edit: ForkEdit) {
  const key = await signingKey();
  const publicKey = encode(new Uint8Array(await crypto.subtle.exportKey('raw', key.publicKey)));
  const record: SignedRecord = { ...edit, format: 'infinipedia-fork-v1', publicKey };
  validate(record, edit.parent, edit.passage);
  const bytes = encoder.encode(canonicalJson(record));
  const signature = await crypto.subtle.sign('Ed25519', key.privateKey, bytes);
  return encode(bytes) + '.' + encode(new Uint8Array(signature));
}

export async function verifyFork(token: string, parent: string, passage: number): Promise<SignedRecord> {
  // Bound the work before decoding input from a shared URL, including for multibyte wording.
  if (token.length > 24000) throw new Error('This edit is too large.');
  const parts = token.split('.');
  if (parts.length !== 2 || parts[1].length !== 86) throw new Error('Incomplete signed edit.');
  const bytes = decode(parts[0]);
  const record: SignedRecord = JSON.parse(decoder.decode(bytes));
  validate(record, parent, passage);
  const key = await crypto.subtle.importKey('raw', decode(record.publicKey), 'Ed25519', false, ['verify']);
  if (!(await crypto.subtle.verify('Ed25519', key, decode(parts[1]), bytes))) throw new Error('Invalid signature.');
  return record;
}

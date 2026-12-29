import type { AccountService } from '@bitsocial/account-client';
import type { Profile, Host } from './profile.ts';

export type Pending = { kind: 'signup' | 'credentials'; email: string; service: AccountService };
export type Account = {
  revision: string;
  address: string;
  publicKey: string;
  name: string;
  backedUp: boolean;
  login?: { service: AccountService; email: string };
  pending?: Pending;
  ownNode?: string;
  profile?: Profile;
};
export type PrivateAccount = { account: Account; seed: string; token?: string; own?: Host };
type Box = { key: CryptoKey; iv: Uint8Array<ArrayBuffer>; ciphertext: ArrayBuffer };
const metadata = 'bitsocial';
const secret = 'bitsocial-private';

export function signingDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('infinipedia-signing', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('keys');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function get<T>(name: string) {
  const db = await signingDatabase();
  try {
    const request = db.transaction('keys').objectStore('keys').get(name);
    return await new Promise<T | undefined>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

// The page only needs public identity and the account menu's state. The
// non-extractable device key, bearer credentials and seed stay in workers.
export const activeAccount = () => get<Account>(metadata);

export async function unlock(revision: string): Promise<PrivateAccount> {
  const sealed = await get<Box>(secret);
  if (!sealed) throw new Error('account_changed');
  const bytes = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: sealed.iv }, sealed.key, sealed.ciphertext);
  const record: PrivateAccount = JSON.parse(new TextDecoder().decode(bytes));
  if (record.account.revision !== revision) throw new Error('account_changed');
  return record;
}

async function seal(record: PrivateAccount): Promise<Box> {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(record)));
  return { key, iv, ciphertext };
}

// Compare the version inside the write transaction. No late result from
// another tab may replace a newer login or undo logout.
export async function saveAccount(expected: string | undefined, next?: PrivateAccount) {
  const record = next && { ...next, account: { ...next.account, revision: crypto.randomUUID() } };
  const box = record && (await seal(record));
  const db = await signingDatabase();
  try {
    return await new Promise<Account | undefined>((resolve, reject) => {
      const tx = db.transaction('keys', 'readwrite');
      const store = tx.objectStore('keys');
      const read = store.get(metadata);
      let changed = false;
      read.onsuccess = () => {
        if (read.result?.revision !== expected) {
          changed = true;
          tx.abort();
        } else if (record) {
          try {
            store.put(box, secret);
            store.put(record.account, metadata);
          } catch {
            tx.abort();
          }
        } else {
          store.delete(metadata);
          store.delete(secret);
        }
      };
      tx.onabort = () => reject(new Error(changed ? 'account_changed' : 'storage_failed'));
      tx.oncomplete = () => resolve(record?.account);
    });
  } finally {
    db.close();
  }
}

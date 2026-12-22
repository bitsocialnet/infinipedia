import { activeAccount, signingDatabase, unlock } from './accounts/vault';
import { decode } from './base64url';
import { signJob, type SigningJob } from './sign-job';

// All persistent key operations stay off the reader thread. In particular, some WebKit
// contexts block while cloning a non-extractable CryptoKey into IndexedDB.
self.onmessage = async ({ data: { job, expected } }: MessageEvent<{ job: SigningJob; expected?: string }>) => {
  const changed = () => self.postMessage({ changed: true });
  try {
    const account = await activeAccount();
    if (account?.publicKey !== expected) return changed();
    const key = account ? await accountKeys(account.revision) : await storedSigningKey();
    try {
      const token = await signJob(job, key);
      if ((await activeAccount())?.publicKey !== expected) return changed();
      self.postMessage({ token });
    } catch (error) {
      self.postMessage({ error: error instanceof Error ? error.message : 'Could not sign this change.' });
    }
  } catch {
    self.postMessage({ unavailable: true });
  }
};

async function accountKeys(revision: string): Promise<CryptoKeyPair> {
  const { account, seed } = await unlock(revision);
  const pub = decode(account.publicKey);
  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'OKP', crv: 'Ed25519', d: seed.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', ''), x: account.publicKey },
    'Ed25519',
    false,
    ['sign'],
  );
  return { privateKey: key, publicKey: await crypto.subtle.importKey('raw', pub, 'Ed25519', true, ['verify']) };
}

// Structured cloning keeps the private key non-extractable. The read/write transaction also gives
// two tabs signing their first edits the same identity.
async function storedSigningKey(): Promise<CryptoKeyPair> {
  const db = await signingDatabase();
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
        else {
          try {
            keys.add(generated, 'author');
          } catch {
            transaction.abort();
          }
        }
      };
      transaction.oncomplete = () => resolve(pair);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

import { signJob, type SigningJob } from './sign-job';

// All persistent key operations stay off the reader thread. In particular, some WebKit
// contexts block while cloning a non-extractable CryptoKey into IndexedDB.
self.onmessage = async ({ data }: MessageEvent<SigningJob>) => {
  try {
    const key = await storedSigningKey();
    try {
      self.postMessage({ token: await signJob(data, key) });
    } catch (error) {
      self.postMessage({ error: error instanceof Error ? error.message : 'Could not sign this change.' });
    }
  } catch {
    self.postMessage({ unavailable: true });
  }
};

// Structured cloning keeps the private key non-extractable. The read/write transaction also gives
// two tabs signing their first edits the same identity.
async function storedSigningKey(): Promise<CryptoKeyPair> {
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

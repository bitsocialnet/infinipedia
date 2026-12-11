// A read-write transaction commits only if the exact document verified by the caller is still current.
// Return the document seen by the transaction so a competing writer can verify it before retrying.
export function accessEditionCache(key: string, replacement?: { expected: string | undefined; value: string }): Promise<string | undefined> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('infinipedia-editions', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('editions');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const transaction = db.transaction('editions', replacement ? 'readwrite' : 'readonly');
      const editions = transaction.objectStore('editions');
      const read = editions.get(key);
      let current: string | undefined;
      read.onsuccess = () => {
        current = typeof read.result === 'string' ? read.result : undefined;
        if (replacement && current === replacement.expected) editions.put(replacement.value, key);
      };
      transaction.oncomplete = () => resolve(current);
      transaction.onabort = () => reject(transaction.error);
      db.close();
    };
  });
}

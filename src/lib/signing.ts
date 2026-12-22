import { signJob, type SigningJob } from './sign-job';

let temporary: Promise<CryptoKeyPair> | undefined;
export const keyUnavailable =
  'This browser could not open or save your signing key. Retry or use a separate key for this tab. A temporary key cannot sign as your usual identity.';

export async function signInBrowser(job: SigningJob, useTemporary: boolean): Promise<string> {
  if (useTemporary) {
    // Each standalone issue needs its own identity, even when two are created in the same tab.
    if (job.kind === 'issue') {
      if (job.prior || job.draft.feed) throw new Error('A continuing edition needs a saved signing key.');
      return signJob(job, (await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify'])) as CryptoKeyPair);
    }
    temporary ??= crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']) as Promise<CryptoKeyPair>;
    return signJob(job, await temporary);
  }
  let worker: Worker;
  try {
    worker = new Worker(new URL('./signing.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    throw new Error(keyUnavailable);
  }
  let timer: number | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const unavailable = () => reject(new Error(keyUnavailable));
      worker.onerror = unavailable;
      worker.onmessage = ({ data }) => {
        if (data.unavailable) unavailable();
        else if (data.error) reject(new Error(data.error));
        else resolve(data.token);
      };
      timer = window.setTimeout(unavailable, 5000);
      worker.postMessage(job);
    });
  } finally {
    window.clearTimeout(timer);
    worker.terminate();
  }
}

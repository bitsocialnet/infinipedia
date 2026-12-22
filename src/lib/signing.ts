import { signJob, type SigningJob } from './sign-job';

let temporary: Promise<CryptoKeyPair> | undefined;
export const keyUnavailable =
  'This browser could not open or save your signing key. Retry or use a separate key for this tab. A temporary key cannot sign as your usual identity.';

export async function signInBrowser(job: SigningJob, useTemporary: boolean, expected?: string): Promise<string> {
  if (useTemporary && expected) throw new Error('Sign out before using a separate signing key.');
  if (useTemporary) {
    // Each standalone issue needs its own identity, even when two are created in the same tab.
    if (job.kind === 'issue') {
      if (job.prior || job.draft.feed) throw new Error('A continuing edition needs a saved signing key.');
      return signJob(job, (await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify'])) as CryptoKeyPair);
    }
    temporary ??= crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']) as Promise<CryptoKeyPair>;
    return signJob(job, await temporary);
  }
  const failure = expected ? 'Could not use this Bitsocial account. Check your account and site storage, then try again.' : keyUnavailable;
  let worker: Worker;
  try {
    worker = new Worker(new URL('./signing.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    throw new Error(failure);
  }
  let timer: number | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const unavailable = () => reject(new Error(failure));
      worker.onerror = unavailable;
      worker.onmessage = ({ data }) => {
        if (data.changed) reject(new Error('Your account changed. Check your signing identity and try again.'));
        else if (data.unavailable) unavailable();
        else if (data.error) reject(new Error(data.error));
        else resolve(data.token);
      };
      timer = window.setTimeout(unavailable, 5000);
      worker.postMessage({ job, expected });
    });
  } finally {
    window.clearTimeout(timer);
    worker.terminate();
  }
}

import { signJob, type SigningJob } from './sign-job';

let temporary: Promise<CryptoKeyPair> | undefined;
export const keyUnavailable = 'This browser could not save your account. Try again, or continue without saving on this device.';

export async function signInBrowser(job: SigningJob, useTemporary: boolean, expected?: string): Promise<string> {
  if (useTemporary && expected) throw new Error('Sign out before you continue without saving.');
  if (useTemporary) {
    // Each standalone issue needs its own identity, even when two are created in the same tab.
    if (job.kind === 'issue') {
      if (job.prior || job.draft.feed) throw new Error('A collection with updates needs an account that this browser can save.');
      return signJob(job, (await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify'])) as CryptoKeyPair);
    }
    temporary ??= crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']) as Promise<CryptoKeyPair>;
    return signJob(job, await temporary);
  }
  const failure = expected ? 'Could not use this account. Check it and your browser’s site storage, then try again.' : keyUnavailable;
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
        if (data.changed) reject(new Error('Your account changed. Check which one you are using and try again.'));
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

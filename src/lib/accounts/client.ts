import { useSyncExternalStore } from 'react';
import { DEFAULT_ACCOUNT_SERVICE } from '@bitsocial/account-client';
import type { Request, Reply } from './messages';
import { activeAccount, type Account } from './vault';

// Email sign-up through the service every Bitsocial app shares, unless the build names another one or "off". If it does
// not answer, the dialog offers a key on this device.
const namedHost: string | undefined = import.meta.env.VITE_FORGE_RPC_URL?.trim();
export const defaultHost = namedHost === 'off' ? '' : namedHost || DEFAULT_ACCOUNT_SERVICE;
let state: { ready: boolean; account?: Account; unavailable?: boolean } = { ready: false };
const listeners = new Set<() => void>();
let generation = 0;
export async function refreshAccount() {
  const ticket = ++generation;
  const next: typeof state = await activeAccount().then(
    (account) => ({ ready: true, account }),
    () => ({ ready: true, unavailable: true, account: state.account }),
  );
  if (ticket !== generation) return;
  if (state.ready && state.account?.revision === next.account?.revision && state.unavailable === next.unavailable) return;
  state = next;
  for (const notify of listeners) notify();
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};
export const useAccount = () => useSyncExternalStore(subscribe, () => state);

export function observeAccount() {
  const channel = typeof BroadcastChannel !== 'undefined' && new BroadcastChannel('infinipedia-account');
  const refresh = () => void refreshAccount();
  refresh();
  if (channel) channel.onmessage = refresh;
  window.addEventListener('focus', refresh);
  window.addEventListener('pageshow', refresh);
  return () => {
    window.removeEventListener('focus', refresh);
    window.removeEventListener('pageshow', refresh);
    if (channel) channel.close();
  };
}

export async function accountRequest(request: Request, expected?: string, signal?: AbortSignal): Promise<Reply> {
  let worker: Worker | undefined;
  const cancel = AbortSignal.timeout(request.type === 'profile' ? 75_000 : 100_000);
  const timeout = signal ? AbortSignal.any([cancel, signal]) : cancel;
  try {
    worker = new Worker(new URL('./account.worker.ts', import.meta.url), { type: 'module' });
    const response = await new Promise<Reply>((resolve, reject) => {
      timeout.throwIfAborted();
      timeout.addEventListener('abort', () => reject(timeout.reason), { once: true });
      worker!.onerror = worker!.onmessageerror = () => reject(new Error('request_failed'));
      worker!.onmessage = ({ data }: MessageEvent<Reply>) => resolve(data);
      worker!.postMessage({ request, expected });
    });
    return response;
  } catch {
    return { error: 'request_failed' };
  } finally {
    worker?.terminate();
    if (request.type !== 'discover') await refreshAccount();
  }
}

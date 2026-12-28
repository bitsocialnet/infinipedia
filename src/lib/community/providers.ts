// Groups travel over IPFS. These public services carry the records, and every record is checked against the group's key,
// so a provider can be slow or refuse but cannot change what a group published. Readers can replace the whole list.
import { useSyncExternalStore } from 'react';

export type Providers = { gateways: string[]; pubsub: string[] };
export const defaultProviders: Providers = {
  gateways: ['https://ipfsgateway.xyz', 'https://gateway.routing.lol', 'https://gateway.routerofbitsocial.xyz'],
  pubsub: ['https://pubsubprovider.xyz/api/v0', 'https://pubsub.routing.lol/api/v0'],
};

const key = 'infinipedia:providers';
const listeners = new Set<() => void>();

// HTTPS, or a service on the reader's own computer. A login in the address would be stored in plain text.
export function providerUrl(value: string): string | undefined {
  try {
    const url = new URL(value.trim());
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash) return;
    return url.href.replace(/\/$/, '');
  } catch {
    return;
  }
}

export function parseProviders(value: unknown): Providers | undefined {
  const list = (entry: unknown) => {
    if (!Array.isArray(entry) || !entry.length || entry.length > 8) return;
    const urls = entry.map((url) => (typeof url === 'string' ? providerUrl(url) : undefined));
    return urls.every((url) => url !== undefined) ? [...new Set(urls)] : undefined;
  };
  const saved = value as Partial<Providers> | null;
  const gateways = list(saved?.gateways);
  const pubsub = list(saved?.pubsub);
  return gateways && pubsub && { gateways, pubsub };
}

function read(): Providers {
  try {
    return parseProviders(JSON.parse(localStorage.getItem(key) ?? 'null')) ?? defaultProviders;
  } catch {
    return defaultProviders;
  }
}

let snapshot: Providers | undefined;
export const providers = () => (snapshot ??= read());

export function saveProviders(next?: Providers) {
  snapshot = next ?? defaultProviders;
  try {
    if (next) localStorage.setItem(key, JSON.stringify(next));
    else localStorage.removeItem(key);
  } catch {
    // The choice still holds for this visit.
  }
  for (const notify of listeners) notify();
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};
export const useProviders = () => useSyncExternalStore(subscribe, providers);

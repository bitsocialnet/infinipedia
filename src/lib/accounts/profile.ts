import { privateKeyFromRaw } from '@libp2p/crypto/keys';
import { peerIdFromString } from '@libp2p/peer-id';
import { createIPNSRecord, marshalIPNSRecord } from 'ipns';
import { decode } from '../base64url.ts';
import { identity } from './identity.ts';
import { isTimestamp } from './messages.ts';

export type Host = { node: string; authKey: string };
export type Profile = { title?: string; node: string; started: boolean };
export type ProfileAction = 'lookup' | 'create' | 'rotate';

export function nodeOrigin(input: string): string {
  const url = new URL(input.trim());
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (!/^wss?:\/\/[^/@?#\s\\]+\/?$/i.test(input.trim()) || (url.protocol !== 'wss:' && !(local && url.protocol === 'ws:'))) {
    throw new Error('invalid_node');
  }
  return url.origin;
}

type Json = Record<string, unknown>;
const object = (value: unknown): value is Json => typeof value === 'object' && !!value && !Array.isArray(value);
const failed = () => new Error('profile_unavailable');

// A short-lived BSIP-17 connection. Read one snapshot per subscription, then
// close the socket to detach all listeners without stopping a hosted profile.
// Never surface raw socket errors or URLs, which may contain the credential.
async function connect({ node, authKey }: Host, signal: AbortSignal) {
  if (!/^[\w-]{1,512}$/.test(authKey)) throw new Error('invalid_node');
  signal.throwIfAborted();
  const socket = new WebSocket(nodeOrigin(node) + '/' + authKey);
  let id = 0;
  let stop: () => void;
  const ready = new Promise<void>((resolve, reject) => {
    stop = () => reject(failed());
    socket.onopen = () => resolve();
  });
  const close = () => {
    signal.removeEventListener('abort', close);
    stop();
    socket.close();
  };
  socket.onclose = socket.onerror = close;
  signal.addEventListener('abort', close, { once: true });
  await ready;

  // Calls are sequential. Both Forge and a standalone node can emit the first
  // notification before the response that assigns its subscription ID.
  function request(method: string, params?: Json, event?: 'update' | 'communitieschange'): Promise<Json> {
    if (socket.readyState !== WebSocket.OPEN || signal.aborted) return Promise.reject(failed());
    const current = ++id;
    return new Promise((resolve, reject) => {
      const pending = new Map<number, Json>();
      let subscription: number | undefined;
      stop = () => reject(failed());
      socket.onmessage = ({ data }) => {
        try {
          const message: unknown = JSON.parse(data);
          if (!object(message) || message.jsonrpc !== '2.0') throw failed();
          if (message.id === current) {
            if (object(message.error)) {
              const details = message.error.data;
              if (object(details) && details.reason === 'No anchor record has been published for this community; sign sequence 0') {
                reject(new Error('first_anchor'));
              } else if (object(details) && details.limit === 'newFreeCommunitiesPerDay' && isTimestamp(details.retryAt)) {
                // Forge gives out a limited number of free communities a day, and a profile is one.
                reject(Object.assign(new Error('profile_daily_limit'), { retryAt: details.retryAt }));
              } else reject(failed());
              return;
            }
            if (!object(message.result)) throw failed();
            if (!event) return resolve(message.result);
            const value = message.result.subscriptionId;
            if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) throw failed();
            subscription = value;
          } else if (event && object(message.params) && message.params.event === event && typeof message.params.subscription === 'number') {
            if (!object(message.params.result) || pending.size > 8) throw failed();
            pending.set(message.params.subscription, message.params.result);
          }
          if (subscription && pending.has(subscription)) resolve(pending.get(subscription)!);
        } catch {
          reject(failed());
        }
      };
      socket.send(JSON.stringify({ jsonrpc: '2.0', id: current, method, params: params ? [params] : [] }));
    });
  }
  return { request, close };
}

function configuration(address: string, title: string, own: boolean) {
  return {
    ...(title ? { title } : {}),
    anchor: { publicKey: address },
    roles: { [address]: { role: 'owner' } },
    suggested: { uiType: 'author' },
    settings: {
      ...(own && { disablePubsubChallengeExchange: true }),
      fetchThumbnailUrls: false,
      challenges: [{ name: 'fail', options: { error: 'Only the owner can post to this profile.' }, publicOptions: ['error'], exclude: [{ roles: ['owner'] }] }],
      pages: { posts: [{ name: 'new', preloaded: true }], replies: [] },
    },
  };
}

function asProfile(payload: Json, address: string) {
  const local = payload.localCommunity;
  if (!object(local)) throw failed();
  const published = object(payload.community) ? payload.community : local;
  const { roles, suggested } = published;
  const { signer, anchor } = local;
  if (
    local.address !== address ||
    !object(anchor) ||
    anchor.publicKey !== address ||
    !object(roles) ||
    !object(roles[address]) ||
    roles[address].role !== 'owner' ||
    Object.entries(roles).some(([author, role]) => author !== address && object(role) && role.role === 'owner') ||
    !object(suggested) ||
    suggested.uiType !== 'author' ||
    !object(signer) ||
    typeof signer.address !== 'string' ||
    signer.address === address ||
    !/^12D3KooW[1-9A-HJ-NP-Za-km-z]{44}$/.test(signer.address) ||
    peerIdFromString(signer.address).toString() !== signer.address
  )
    throw failed();
  return {
    minter: signer.address,
    title: typeof published.title === 'string' ? published.title : undefined,
    started: local.started === true,
    anchored: local.anchorRecordSequence !== undefined && local.anchorRecordSequence !== null,
  };
}

export async function runProfile(host: Host, seed: string, action: ProfileAction, title = '', own = false, cancel?: AbortSignal): Promise<Profile | undefined> {
  const timeout = AbortSignal.timeout(65_000);
  const signal = cancel ? AbortSignal.any([cancel, timeout]) : timeout;
  const { address, publicKey } = await identity(seed);
  const { request, close } = await connect(host, signal);
  const key = { publicKey: address };
  try {
    const { communities } = await request('communitiesSubscribe', undefined, 'communitieschange');
    if (!Array.isArray(communities)) throw failed();
    const exists = communities.some((item) => object(item) && item.publicKey === address);
    if (!exists && action === 'lookup') return;
    const profile = asProfile(
      exists ? await request('communityUpdateSubscribe', key, 'update') : await request('createCommunity', configuration(address, title, own)),
      address,
    );
    const result = { node: host.node, title: profile.title, started: profile.started && profile.anchored };
    if (action === 'lookup') return result;
    let sequence: bigint | undefined;
    if (!exists && action === 'create') sequence = 0n;
    else if (!profile.anchored || action === 'rotate') {
      try {
        const prepared = await request('prepareAnchorPublish', key);
        if (!prepared.hasPersistedAnchorRecord || action === 'rotate') {
          const seq = prepared.nextSequence;
          if (!((typeof seq === 'number' && Number.isSafeInteger(seq)) || (typeof seq === 'string' && /^\d{1,20}$/.test(seq))) || BigInt(seq) <= 0n) throw failed();
          sequence = BigInt(seq);
        }
      } catch (error) {
        if (action === 'create' && error instanceof Error && error.message === 'first_anchor') sequence = 0n;
        else throw error;
      }
    }
    if (sequence !== undefined) {
      // Same BSIP-11 record and validity as pkc-js createAnchorIpnsRecord.
      const secret = privateKeyFromRaw(new Uint8Array([...Uint8Array.from(atob(seed), (c) => c.charCodeAt(0)), ...decode(publicKey)]));
      const value = '/ipns/' + profile.minter;
      const record = await createIPNSRecord(secret, value, sequence, 100 * 365 * 24 * 60 * 60 * 1000);
      const recordBase64 = btoa(String.fromCharCode(...marshalIPNSRecord(record)));
      const accepted = await request('publishAnchorRecord', { ...key, recordBase64 });
      if (accepted.anchorPublicKey !== address || accepted.value !== value || String(accepted.sequence) !== String(sequence)) throw failed();
    }
    if (!profile.started) {
      const started = asProfile(await request('startCommunity', key, 'update'), address);
      if (!started.started || started.minter !== profile.minter) throw failed();
    }
    return { ...result, started: true };
  } finally {
    close();
  }
}

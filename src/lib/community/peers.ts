// The computers this browser is connected to, for the map in the settings. Nothing here runs until someone opens it.
import type PKC from '@pkcprotocol/pkc-js';
import type { Peer, Place } from './messages.ts';

type Client = Awaited<ReturnType<typeof PKC>>;

const lookup = 'https://free.freeipapi.com/api/v1/json/';
const places = new Map<string, Place | undefined>();
// What comes before this in an address belongs to a relay, not to the peer.
const relay = '/p2p-circuit';

// Some hosts put their address in a name with dashes, such as 89-36-231-48.example.
export function addressOf(peer: string): string | undefined {
  if (peer.includes(relay)) return;
  const parts = /\/ip4\/(\d+)\.(\d+)\.(\d+)\.(\d+)\//.exec(peer) ?? /\/dns[46]?\/(?:[^/]*?[^\d/-])?(\d+)-(\d+)-(\d+)-(\d+)\./.exec(peer);
  const [a, b, c, d] = parts?.slice(1).map(Number) ?? [];
  if (![a, b, c, d].every((part) => part <= 255)) return;
  const reserved =
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 172 && b >= 16 && b < 32) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254) ||
    (a === 100 && b >= 64 && b < 128);
  return reserved ? undefined : [a, b, c, d].join('.');
}

export function transportOf(peer: string) {
  const own = peer.split(relay).at(-1)!;
  if (own.includes('/webrtc')) return 'WebRTC';
  if (own !== peer) return 'Relay';
  return own.includes('/webtransport') ? 'WebTransport' : 'WebSocket';
}

function placeOf(peer: string): Place | undefined {
  const ip = addressOf(peer);
  if (!ip || places.has(ip)) return ip ? places.get(ip) : undefined;
  places.set(ip, undefined);
  fetch(lookup + ip, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10_000) })
    .then((response) => (response.ok ? response.json() : undefined))
    .then((found) => {
      const { latitude: lat, longitude: lon, cityName, countryName } = found ?? {};
      if (typeof lat !== 'number' || typeof lon !== 'number' || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
      const name = [cityName, countryName].filter((part) => typeof part === 'string' && part).join(', ');
      places.set(ip, { lat, lon, name: name.slice(0, 80) });
    })
    .catch(() => {});
  return;
}

export function peersOf(client: Client): Peer[] {
  const peers = new Map<string, Peer>();
  for (const { remotePeer, remoteAddr, timeline } of client.clients.libp2pJsClients.libp2pjs.heliaNode.libp2p.getConnections()) {
    const id = remotePeer.toString();
    const address = remoteAddr.toString();
    if (!peers.has(id)) peers.set(id, { id, transport: transportOf(address), since: timeline.open, place: placeOf(address) });
  }
  return [...peers.values()].sort((a, b) => a.since - b.since);
}

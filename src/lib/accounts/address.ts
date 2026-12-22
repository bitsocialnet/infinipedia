import { publicKeyFromRaw } from '@libp2p/crypto/keys';
import { peerIdFromPublicKey } from '@libp2p/peer-id';

// A Bitsocial address identifies a key. It does not prove there is a hosted
// profile for it, or that its owner controls a particular display name.
export function bitsocialAddress(raw: Uint8Array) {
  return peerIdFromPublicKey(publicKeyFromRaw(raw)).toString();
}

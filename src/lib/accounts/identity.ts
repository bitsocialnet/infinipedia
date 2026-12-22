import { publicKeyFromRaw } from '@libp2p/crypto/keys';
import { peerIdFromPublicKey } from '@libp2p/peer-id';
import { decode, encode } from '../base64url.ts';
import { accountClient, importAccountSigner } from './bsip26.ts';

export const forge = accountClient('infinipedia', async (seed, message) => {
  const { key, publicKey } = await importAccountSigner(seed);
  const signature = await crypto.subtle.sign('Ed25519', key, new TextEncoder().encode(message));
  return { publicKey, signature: btoa(String.fromCharCode(...new Uint8Array(signature))) };
});

export function newAccountKey() {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
}

// The same Ed25519 public key is a libp2p PeerId on Bitsocial and base64url
// in existing Infinipedia signatures. Keep both wire formats unchanged.
export async function identity(seed: string) {
  const { key, publicKey } = await importAccountSigner(seed);
  const raw = decode(publicKey.replaceAll('+', '-').replaceAll('/', '_'));
  const address = peerIdFromPublicKey(publicKeyFromRaw(raw)).toString();
  const pair = { privateKey: key, publicKey: await crypto.subtle.importKey('raw', raw, 'Ed25519', true, ['verify']) };
  return { pair, publicKey: encode(raw), address };
}

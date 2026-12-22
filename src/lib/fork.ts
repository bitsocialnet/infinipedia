import { encode, decode } from './base64url.ts';
import { canonicalJson } from './cid.ts';

export const forkLimits = { author: 60, wording: 2000, source: 400 } as const;

export type ForkEdit = {
  parent: string;
  passage: number;
  wording: string;
  author: string;
  source: string;
};

type SignedRecord = ForkEdit & { format: 'infinipedia-fork-v1'; publicKey: string };

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

export function validSource(value: string) {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isText(value: unknown, max: number) {
  return typeof value === 'string' && value.length > 0 && value.length <= max && value === value.trim() && !/[\r\n]/.test(value);
}

function validate(record: SignedRecord, parent: string, passage: number) {
  if (
    record?.format !== 'infinipedia-fork-v1' ||
    record.parent !== parent ||
    record.passage !== passage ||
    !isText(record.author, forkLimits.author) ||
    !isText(record.wording, forkLimits.wording) ||
    !isText(record.source, forkLimits.source) ||
    !validSource(record.source) ||
    typeof record.publicKey !== 'string' ||
    record.publicKey.length !== 43
  )
    throw new Error('This edit does not match the proposal or contains invalid fields.');
}

export async function signFork(edit: ForkEdit, key: CryptoKeyPair) {
  const publicKey = encode(new Uint8Array(await crypto.subtle.exportKey('raw', key.publicKey)));
  const record: SignedRecord = { ...edit, format: 'infinipedia-fork-v1', publicKey };
  validate(record, edit.parent, edit.passage);
  const bytes = encoder.encode(canonicalJson(record));
  const signature = await crypto.subtle.sign('Ed25519', key.privateKey, bytes);
  return encode(bytes) + '.' + encode(new Uint8Array(signature));
}

export async function verifyFork(token: string, parent: string, passage: number): Promise<SignedRecord> {
  // Bound the work before decoding input from a shared URL, including for multibyte wording.
  if (token.length > 24000) throw new Error('This edit is too large.');
  const parts = token.split('.');
  if (parts.length !== 2 || parts[1].length !== 86) throw new Error('Incomplete signed edit.');
  const bytes = decode(parts[0]);
  const record: SignedRecord = JSON.parse(decoder.decode(bytes));
  validate(record, parent, passage);
  const key = await crypto.subtle.importKey('raw', decode(record.publicKey), 'Ed25519', false, ['verify']);
  if (!(await crypto.subtle.verify('Ed25519', key, decode(parts[1]), bytes))) throw new Error('Invalid signature.');
  return record;
}

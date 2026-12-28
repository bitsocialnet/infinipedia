import { decode, encode } from './base64url.ts';
import { canonicalJson, cidOf } from './cid.ts';
import { maxToken, packLink, unpackLink } from './link.ts';

// A passage travels in the fragment. Keep the quote even when its revision can no longer be loaded.
// Authenticating the writer's claim about the quote is separate from checking it against Wikipedia.
export type Original = { title: string; revision: number; version: string; live: boolean; passage: number; quote: string };
// What the writer says about AI in this edit. Older links leave it out.
export type AiUse = 'none' | 'checked' | 'unchecked';
export type Change = { wording: string; reason: string; source: string; author: string; ai?: AiUse };
export type SignedEdit = Change & { parent: string; publicKey: string; signature: string };
export type Passage = { original: Original; edits: SignedEdit[] };
export const limits = { wording: 6000, reason: 480, source: 1200, author: 60, edits: 12, token: maxToken };
const format = 'infinipedia-passage-v1';
const bytes = (value: unknown) => new TextEncoder().encode(canonicalJson(value));

// A citation has to be a page a reader can open. Links that carry a login never leave the browser.
export function validSource(value: string) {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

function line(value: string, limit: number) {
  return typeof value === 'string' && value === value.trim() && value.length > 0 && value.length <= limit && !/[\r\n]/.test(value);
}

function checkOriginal(origin: Original) {
  if (
    !line(origin?.title, 512) ||
    !Number.isSafeInteger(origin.revision) ||
    origin.revision < 1 ||
    !line(origin.version, 64) ||
    !/^b[a-z2-7]{58}$/.test(origin.version) ||
    typeof origin.live !== 'boolean' ||
    !Number.isSafeInteger(origin.passage) ||
    origin.passage < 0 ||
    !line(origin.quote, limits.wording) ||
    Object.keys(origin).length !== 6
  )
    throw new Error('Invalid starting passage.');
}

function checkChange(change: Change, before: string) {
  if (!line(change?.author, limits.author) || !line(change.wording, limits.wording) || !line(change.reason, limits.reason))
    throw new Error('Enter a display name, one paragraph and a short explanation.');
  if (change.wording === before) throw new Error('Change the wording before creating your version.');
  if (change.ai !== undefined && !['none', 'checked', 'unchecked'].includes(change.ai)) throw new Error('Say whether AI wrote this text.');
  if (!line(change.source, limits.source) || !validSource(change.source)) throw new Error('Add an HTTP or HTTPS source without login details.');
}

const previousText = ({ original, edits }: Passage) => edits.at(-1)?.wording ?? original.quote;
const firstParent = (original: Original) => cidOf({ format, original });

export async function addEdit(passage: Passage, change: Change, key: CryptoKeyPair): Promise<string> {
  const { original, edits } = passage;
  checkOriginal(original);
  checkChange(change, previousText(passage));
  if (edits.length >= limits.edits) throw new Error('This link has reached its revision limit. Start a new version from the article.');
  const previous = edits.at(-1);
  const parent = previous ? await cidOf(previous) : await firstParent(original);
  const publicKey = encode(new Uint8Array(await crypto.subtle.exportKey('raw', key.publicKey)));
  const edit = { ...change, parent, publicKey };
  const signature = encode(new Uint8Array(await crypto.subtle.sign('Ed25519', key.privateKey, bytes(edit))));
  const data = bytes({ format, original, edits: [...edits, { ...edit, signature }] });
  const tooLong = 'This link is too long. Shorten the edit or start again from the article.';
  return packLink(data, tooLong);
}

export async function readPassage(token: string): Promise<Passage> {
  const result = await unpackLink<Passage & { format: string }>(token);
  if (result?.format !== format || Object.keys(result).length !== 3 || !Array.isArray(result.edits) || result.edits.length < 1 || result.edits.length > limits.edits)
    throw new Error('Unknown passage format.');
  const { original, edits } = result;
  checkOriginal(original);
  let parent = await firstParent(original);
  let before = original.quote;
  for (const signed of edits) {
    checkChange(signed, before);
    const { signature, ...edit } = signed;
    if (Object.keys(signed).length !== (signed.ai === undefined ? 7 : 8) || edit.parent !== parent || !line(edit.publicKey, 43) || !line(signature, 86))
      throw new Error('Unexpected edit history.');
    const key = await crypto.subtle.importKey('raw', decode(edit.publicKey), 'Ed25519', false, ['verify']);
    if (!(await crypto.subtle.verify('Ed25519', key, decode(signature), bytes(edit)))) throw new Error('Invalid signature.');
    parent = await cidOf(signed);
    before = edit.wording;
  }
  return { original, edits };
}

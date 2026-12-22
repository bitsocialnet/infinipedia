import { decode, encode } from './base64url.ts';
import { canonicalJson, cidOf } from './cid.ts';
import { validSource } from './fork.ts';

// A passage travels in the fragment. Keep the quote even when its revision can no longer be loaded.
// Authenticating the writer's claim about the quote is separate from checking it against Wikipedia.
export type Original = { title: string; revision: number; version: string; live: boolean; passage: number; quote: string };
export type Change = { wording: string; reason: string; source: string; author: string };
export type SignedEdit = Change & { parent: string; publicKey: string; signature: string };
export type Passage = { original: Original; edits: SignedEdit[] };
export const limits = { wording: 6000, reason: 480, source: 1200, author: 60, edits: 12, token: 32000 };
const maxDocument = 96 * 1024;
const format = 'infinipedia-passage-v1';
const bytes = (value: unknown) => new TextEncoder().encode(canonicalJson(value));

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
  if (data.length > maxDocument) throw new Error(tooLong);
  const stream = new Blob([data]).stream().pipeThrough(new CompressionStream('gzip'));
  const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
  if (compressed.length > limits.token * 0.75) throw new Error(tooLong);
  return encode(compressed);
}

async function unpack(token: string) {
  if (!token || token.length > limits.token) throw new Error('Invalid link size.');
  const input = new Blob([decode(token)]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await input.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxDocument) {
      await input.cancel();
      throw new Error('Invalid link size.');
    }
    chunks.push(value);
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await new Blob(chunks).arrayBuffer())) as Passage & { format: string };
}

export async function readPassage(token: string): Promise<Passage> {
  const result = await unpack(token);
  if (result?.format !== format || Object.keys(result).length !== 3 || !Array.isArray(result.edits) || result.edits.length < 1 || result.edits.length > limits.edits)
    throw new Error('Unknown passage format.');
  const { original, edits } = result;
  checkOriginal(original);
  let parent = await firstParent(original);
  let before = original.quote;
  for (const signed of edits) {
    checkChange(signed, before);
    const { signature, ...edit } = signed;
    if (Object.keys(signed).length !== 7 || edit.parent !== parent || !line(edit.publicKey, 43) || !line(signature, 86)) throw new Error('Unexpected edit history.');
    const key = await crypto.subtle.importKey('raw', decode(edit.publicKey), 'Ed25519', false, ['verify']);
    if (!(await crypto.subtle.verify('Ed25519', key, decode(signature), bytes(edit)))) throw new Error('Invalid signature.');
    parent = await cidOf(signed);
    before = edit.wording;
  }
  return { original, edits };
}

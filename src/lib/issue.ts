import { decode, encode } from './base64url.ts';
import { canonicalJson, cidOf } from './cid.ts';
import { packLink, unpackLink, maxToken } from './link.ts';
import { readPassage, type Passage } from './passage.ts';

const format = 'infinipedia-issue-v1';
export const issueLimits = { name: 60, principles: 360, feed: 320, articles: 12 };
export type IssueDraft = { name: string; principles: string; feed: string; versions: string[] };
type Index = IssueDraft & { format: typeof format; publicKey: string; issuedAt: string; earlier: string[] };
export type IssueId = `edition-${string}`;
export type Selection = { token: string; passage: Passage; cid: string };
export type Issue = { id: IssueId; token: string; cid: string; index: Index; selections: Selection[] };
const bytes = (doc: unknown) => new TextEncoder().encode(canonicalJson(doc));

function line(text: string, limit: number) {
  return typeof text === 'string' && text.length > 0 && text.length <= limit && text.trim() === text && !/[\r\n]/.test(text);
}

// An update address is optional. No request is made by reading an issue link.
// Support a narrow set of public static files, never arbitrary destinations, credentials or redirects.
export function validFeed(address: string) {
  return (
    line(address, issueLimits.feed) &&
    /^https:\/\/raw\.githubusercontent\.com\/[\w.-]+\/[\w.-]+\/[\w.-]+\/(?:[\w.-]+\/)*[\w.-]+\.json$/.test(address) &&
    new URL(address).href === address
  );
}

function validate(index: Index) {
  if (!line(index.name, issueLimits.name) || !line(index.principles, issueLimits.principles)) throw new Error('Add an edition name and a short editorial statement.');
  if (index.feed !== '' && !validFeed(index.feed)) throw new Error('Use a raw GitHub HTTPS link to a public JSON file, or leave the update address blank.');
  if (!Array.isArray(index.versions) || !index.versions.length || index.versions.length > issueLimits.articles || !index.versions.every((v) => line(v, maxToken)))
    throw new Error('Choose between one and ' + issueLimits.articles + ' versions.');
  if (
    index.format !== format ||
    Object.keys(index).length !== 8 ||
    !line(index.publicKey, 43) ||
    !line(index.issuedAt, 24) ||
    new Date(index.issuedAt).toISOString() !== index.issuedAt ||
    !Array.isArray(index.earlier) ||
    index.earlier.length > 255 ||
    !index.earlier.every((id) => line(id, 59) && /^b[a-z2-7]{58}$/.test(id)) ||
    new Set(index.earlier).size !== index.earlier.length
  )
    throw new Error('Invalid edition history.');
}

async function readSelections(tokens: string[]) {
  const titles = new Set<string>();
  const selections: Selection[] = [];
  for (const token of tokens) {
    const passage = await readPassage(token);
    const title = passage.original.title;
    if (titles.has(title)) throw new Error('Choose just one version of ' + title + ' for this issue.');
    titles.add(title);
    selections.push({ token, passage, cid: await cidOf(passage.edits.at(-1)!) });
  }
  return selections;
}

export async function signIssue(draft: IssueDraft, prior: string | undefined, key: CryptoKeyPair) {
  const publicKey = encode(new Uint8Array(await crypto.subtle.exportKey('raw', key.publicKey)));
  const previous = prior ? await readIssue(prior) : undefined;
  if (previous && previous.index.publicKey !== publicKey) throw new Error('This edition uses a different signing key. Return to the browser that created it.');
  const index: Index = { ...draft, format, publicKey, issuedAt: new Date().toISOString(), earlier: previous ? [...previous.index.earlier, previous.cid] : [] };
  validate(index);
  await readSelections(index.versions);
  const signature = encode(new Uint8Array(await crypto.subtle.sign('Ed25519', key.privateKey, bytes(index))));
  return packLink(bytes({ index, signature }), 'This issue is too large for a link. Choose fewer articles or shorter versions.');
}

export async function readIssue(token: string): Promise<Issue> {
  const doc = await unpackLink<{ index: Index; signature: string }>(token);
  if (!doc?.index || Object.keys(doc).length !== 2 || !line(doc.signature, 86)) throw new Error('Invalid edition.');
  const { index, signature } = doc;
  validate(index);
  const key = await crypto.subtle.importKey('raw', decode(index.publicKey), 'Ed25519', false, ['verify']);
  if (!(await crypto.subtle.verify('Ed25519', key, decode(signature), bytes(index)))) throw new Error('Invalid edition signature.');
  return { id: `edition-${index.publicKey}`, token, cid: await cidOf(doc), index, selections: await readSelections(index.versions) };
}

// The publisher commits to the ordered IDs of preceding issues so a reader can skip a release.
export function succeeds(next: Issue, previous: Issue) {
  const { earlier } = previous.index;
  return next.id === previous.id && next.index.earlier[earlier.length] === previous.cid && earlier.every((id, i) => next.index.earlier[i] === id);
}

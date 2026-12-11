import { planetaryBaselines, planetaryTitles } from '../data/planetary-baselines.ts';
import { baselineRecord } from './baseline-record.ts';
import { canonicalJson, cidOf } from './cid.ts';
import { decode } from './base64url.ts';

export type EditionSource = { label: string; url: string };
export type EditionEdit = { title: string; lead: string; summary: string; sources: EditionSource[] };
export type EditionRevision = EditionEdit & { parent: string; createdAt: string };
export type EditionIndex = { format: 'infinipedia-planetary-v1'; revisions: EditionRevision[] };
export type SignedEdition = { index: EditionIndex; signature: string };
export type VerifiedEdition = { document: SignedEdition; entries: (EditionRevision & { cid: string })[] };
export const maxEditionBytes = 512 * 1024;

export async function baselineHeads() {
  return new Map(await Promise.all(planetaryBaselines.map(async (base) => [base.title, await cidOf(baselineRecord(base))] as const)));
}

function textField(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value === value.trim() && value.length > 0 && value.length <= limit && !/[\r\n]/.test(value);
}

function validSource(source: EditionSource) {
  if (!textField(source?.label, 120) || !textField(source.url, 1024) || !/^https?:\/\//i.test(source.url)) return false;
  const url = new URL(source.url);
  return !url.username && !url.password;
}

export function validateEdit(edit: EditionEdit) {
  if (
    !planetaryTitles.includes(edit?.title) ||
    !textField(edit.lead, 3000) ||
    !textField(edit.summary, 180) ||
    !Array.isArray(edit.sources) ||
    edit.sources.length < 1 ||
    edit.sources.length > 6 ||
    !edit.sources.every(validSource)
  ) {
    throw new Error('Each revision needs a covered title, a single lead paragraph, a summary and one to six cited sources.');
  }
}

// One signature authenticates the ordered index, including each complete revision and its parent.
export async function verifyEdition(doc: SignedEdition, publicKey: string): Promise<VerifiedEdition> {
  const index = doc?.index;
  if (
    index?.format !== 'infinipedia-planetary-v1' ||
    !Array.isArray(index.revisions) ||
    index.revisions.length < planetaryTitles.length ||
    index.revisions.length > 512 ||
    typeof doc.signature !== 'string' ||
    doc.signature.length !== 86
  ) {
    throw new Error('Invalid Planetary Desk edition.');
  }
  const bytes = new TextEncoder().encode(canonicalJson(index));
  if (bytes.length > maxEditionBytes) throw new Error('Edition is too large.');
  const key = await crypto.subtle.importKey('raw', decode(publicKey), 'Ed25519', false, ['verify']);
  if (!(await crypto.subtle.verify('Ed25519', key, decode(doc.signature), bytes))) throw new Error('Edition signature did not verify.');
  const heads = await baselineHeads();
  const entries = [];
  for (const revision of index.revisions) {
    validateEdit(revision);
    if (typeof revision.createdAt !== 'string' || new Date(revision.createdAt).toISOString() !== revision.createdAt || revision.parent !== heads.get(revision.title))
      throw new Error('Revision does not extend the expected parent.');
    const cid = await cidOf(revision);
    heads.set(revision.title, cid);
    entries.push({ ...revision, cid });
  }
  if (new Set(entries.map((entry) => entry.title)).size !== planetaryTitles.length) throw new Error('Edition is missing an article.');
  return { document: doc, entries };
}

export function extendsEdition(next: VerifiedEdition, previous: VerifiedEdition) {
  return previous.entries.every((entry, index) => entry.cid === next.entries[index]?.cid);
}

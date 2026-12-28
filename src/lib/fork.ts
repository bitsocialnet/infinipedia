import { decode } from './base64url.ts';
import { limits } from './passage.ts';

// The first share format, infinipedia-fork-v1. Nothing writes it any more, but a signed link has to keep opening.
export type OldVersion = { format: 'infinipedia-fork-v1'; parent: string; passage: number; wording: string; author: string; source: string; publicKey: string };

const text = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= max && value === value.trim() && !/[\r\n]/.test(value);

function webAddress(value: string) {
  const url = URL.parse(value);
  return !!url && ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
}

export async function readOldVersion(token: string, parent: string): Promise<OldVersion> {
  // Bound the work before decoding input from a shared URL.
  const [body, signature, ...rest] = token.length > 24000 ? [] : token.split('.');
  if (!body || signature?.length !== 86 || rest.length) throw new Error('Incomplete signed edit.');
  const bytes = decode(body);
  const record: OldVersion = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (
    record?.format !== 'infinipedia-fork-v1' ||
    record.parent !== parent ||
    !text(record.author, limits.author) ||
    !text(record.wording, limits.wording) ||
    !text(record.source, limits.source) ||
    !webAddress(record.source) ||
    record.publicKey?.length !== 43
  )
    throw new Error('This edit contains invalid fields.');
  const key = await crypto.subtle.importKey('raw', decode(record.publicKey), 'Ed25519', false, ['verify']);
  if (!(await crypto.subtle.verify('Ed25519', key, decode(signature), bytes))) throw new Error('Invalid signature.');
  return record;
}

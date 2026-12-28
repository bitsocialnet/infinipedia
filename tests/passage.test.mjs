import assert from 'node:assert/strict';
import test from 'node:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import { cidOf } from '../src/lib/cid.ts';
import { addEdit, readPassage } from '../src/lib/passage.ts';

const key = () => crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
const original = {
  title: 'Tea',
  revision: 42,
  version: await cidOf('article'),
  live: true,
  passage: 2,
  quote: 'Tea is a drink.',
};
const change = { author: 'Zoë', source: 'https://example.org/paper', wording: 'Tea is an infusion.', reason: 'Give the preparation method.' };
const doc = { original, edits: [] };
const unpack = (token) => JSON.parse(gunzipSync(Buffer.from(token, 'base64url')));
const pack = (value) => gzipSync(JSON.stringify(value)).toString('base64url');

test('a signed passage and a second author’s response survive the URL without access to the article', async () => {
  const first = await addEdit(doc, change, await key());
  const received = await readPassage(first);
  assert.deepEqual(received.original, original);
  assert.equal(received.edits[0].wording, change.wording);
  const revised = await addEdit(received, { ...change, author: 'Ana', wording: '茶 is tea.' }, await key());
  const { edits } = await readPassage(revised);
  assert.deepEqual(edits[0], received.edits[0]);
  assert.notEqual(edits[0].publicKey, edits[1].publicKey);
  assert.equal(edits[1].parent, await cidOf(edits[0]));
  assert.equal(edits[1].wording, '茶 is tea.');
  assert.equal(received.edits.length, 1);
  const missingParent = unpack(revised);
  missingParent.edits.shift();
  await assert.rejects(readPassage(pack(missingParent)));
});

test('the starting passage, revision, author, explanation and source are all authenticated', async () => {
  const token = await addEdit(doc, change, await key());
  for (const field of ['title', 'revision', 'version', 'live', 'passage', 'quote']) {
    const entry = unpack(token);
    entry.original[field] = { title: 'Coffee', revision: 44, version: await cidOf('other'), live: false, passage: 5, quote: 'Another sentence.' }[field];
    await assert.rejects(readPassage(pack(entry)), field);
  }
  for (const field of ['author', 'reason', 'wording', 'source']) {
    const entry = unpack(token);
    entry.edits[0][field] += 'x';
    await assert.rejects(readPassage(pack(entry)), field);
  }
});

test('a link cannot claim an unchanged edit or contain an unsupported citation or a malformed payload', async () => {
  const pair = await key();
  for (const fields of [
    { wording: original.quote },
    { wording: 'a\nb' },
    { reason: ' ' },
    { author: '' },
    { source: 'https://user:pass@example.org' },
    { source: 'data:text/plain,hello' },
  ]) {
    await assert.rejects(addEdit(doc, { ...change, ...fields }, pair));
  }
  for (const token of ['!', 'x'.repeat(80000), pack(doc), pack({ ...doc, extra: 'x'.repeat(150000) })]) {
    await assert.rejects(readPassage(token));
  }
});

test('the writer’s statement about AI is signed, optional in older links and limited to known answers', async () => {
  assert.equal((await readPassage(await addEdit(doc, change, await key()))).edits[0].ai, undefined);
  const token = await addEdit(doc, { ...change, ai: 'unchecked' }, await key());
  assert.equal((await readPassage(token)).edits[0].ai, 'unchecked');
  for (const ai of ['none', undefined]) {
    const entry = unpack(token);
    entry.edits[0].ai = ai;
    await assert.rejects(readPassage(pack(entry)), 'changed to ' + ai);
  }
  await assert.rejects(addEdit(doc, { ...change, ai: 'maybe' }, await key()));
});

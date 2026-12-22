import assert from 'node:assert/strict';
import test from 'node:test';
import { cidOf } from '../src/lib/cid.ts';
import { readIssue, signIssue, succeeds, validFeed } from '../src/lib/issue.ts';
import { packLink, unpackLink } from '../src/lib/link.ts';
import { addEdit } from '../src/lib/passage.ts';

const key = () => crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
const author = await key();
const publisher = await key();
const format = 'infinipedia-issue-v1';
async function version(title) {
  const original = { title, version: await cidOf(title), revision: 1, passage: 0, quote: 'An opening.', live: true };
  return addEdit(
    { original, edits: [] },
    { author: 'Asha', reason: 'Context', source: 'https://example.org/source', wording: 'An opening about ' + title + '.' },
    author,
  );
}
const tea = await version('Tea');
const water = await version('Water');
const draft = {
  name: 'Inside the kitchen',
  principles: 'Read about food chemistry.',
  feed: 'https://raw.githubusercontent.com/example/kitchen/main/current.json',
  versions: [tea, water],
};

test('one signed issue credits original authors, including the work of other writers', async () => {
  const token = await signIssue(draft, undefined, publisher);
  const { index, selections } = await readIssue(token);
  assert.equal(index.format, format);
  assert.deepEqual(
    selections.map((s) => s.passage.original.title),
    ['Tea', 'Water'],
  );
  assert.equal(selections[1].passage.edits[0].author, 'Asha');
  assert.notEqual(index.publicKey, selections[1].passage.edits[0].publicKey);
  const doc = await unpackLink(token);
  for (const [key, value] of Object.entries({
    name: 'Different',
    principles: 'New rules.',
    feed: '',
    versions: [water, tea],
    earlier: [await cidOf('change')],
    publicKey: selections[0].passage.edits[0].publicKey,
  })) {
    const other = structuredClone(doc);
    other.index[key] = value;
    await assert.rejects(readIssue(await packLink(new TextEncoder().encode(JSON.stringify(other)), 'failed')), key);
  }
  await assert.rejects(readIssue(token.slice(0, -4)));
});

test('updates from the same publisher can skip issues but cannot replace the saved history', async () => {
  const first = await readIssue(await signIssue(draft, undefined, publisher));
  const second = await readIssue(await signIssue({ ...draft, versions: [water] }, first.token, publisher));
  const third = await readIssue(await signIssue({ ...draft, name: 'Food science' }, second.token, publisher));
  const fork = await readIssue(await signIssue({ ...draft, versions: [tea] }, first.token, publisher));
  assert.ok(succeeds(third, first));
  assert.ok(succeeds(third, second));
  for (const [next, old] of [
    [fork, second],
    [third, fork],
    [first, second],
    [second, second],
  ])
    assert.equal(succeeds(next, old), false);
  await assert.rejects(signIssue(draft, first.token, author), /different signing key/);
});

test('issues require a single valid signed version per title and an optional public JSON address', async () => {
  for (const versions of [[], [tea, tea], [tea, water.slice(1)], Array(13).fill(tea)]) await assert.rejects(signIssue({ ...draft, versions }, undefined, publisher));
  assert.ok(validFeed(draft.feed));
  for (const feed of ['http://localhost/foo.json', 'https://example.com/u/r/main/file.json', draft.feed + '?q=foo', draft.feed.replace('main', '..'), ''])
    assert.equal(validFeed(feed), false);
  assert.equal((await readIssue(await signIssue({ ...draft, feed: '' }, undefined, publisher))).index.feed, '');
});

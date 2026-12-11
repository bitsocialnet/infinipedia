import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { canonicalJson, cidOf } from '../src/lib/cid.ts';
import { extendsEdition, verifyEdition } from '../src/lib/edition.ts';
import identity from '../src/data/planetary-identity.json' with { type: 'json' };

const seed = JSON.parse(await readFile(new URL('../public/editions/planetary-desk.json', import.meta.url), 'utf8'));
const pair = generateKeyPairSync('ed25519');
const publicKey = pair.publicKey.export({ format: 'jwk' }).x;
function signed(revisions) {
  const index = { format: seed.index.format, revisions };
  return { index, signature: sign(null, Buffer.from(canonicalJson(index)), pair.privateKey).toString('base64url') };
}

test('the shipped group authenticates all three article leads against their pinned Wikipedia baselines', async () => {
  const edition = await verifyEdition(seed, identity.publicKey);
  assert.deepEqual(
    edition.entries.map((entry) => entry.title),
    ['Pluto', 'Ceres (dwarf planet)', 'Eris (dwarf planet)'],
  );
  await assert.rejects(verifyEdition(seed, publicKey));
  const altered = structuredClone(seed);
  altered.index.revisions[1].sources[0].url = 'https://example.org';
  await assert.rejects(verifyEdition(altered, identity.publicKey));
});

test('even a signed update must preserve the baseline and article parent and have usable sources', async () => {
  const entries = seed.index.revisions;
  const original = await verifyEdition(signed(entries), publicKey);
  const next = { ...entries[1], summary: 'Updated Ceres lead.', parent: await cidOf(entries[1]) };
  const updated = await verifyEdition(signed([...entries, next]), publicKey);
  assert(extendsEdition(updated, original));
  assert(!extendsEdition(original, updated));
  const diverged = await verifyEdition(signed([...entries, { ...next, summary: 'A parallel edit.' }]), publicKey);
  assert(!extendsEdition(diverged, updated));
  await assert.rejects(verifyEdition(signed([...entries, { ...next, parent: await cidOf(entries[0]) }]), publicKey));
  await assert.rejects(verifyEdition(signed([...entries, { ...next, sources: [{ label: 'Source', url: '/relative' }] }]), publicKey));
  await assert.rejects(verifyEdition(signed(entries.slice(1)), publicKey));
});

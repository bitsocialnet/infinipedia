import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import test from 'node:test';
import { verifyFork } from '../src/lib/fork.ts';

// Use a second implementation to produce the wire bytes a recipient might get from a different client.
const keys = generateKeyPairSync('ed25519');
const record = {
  format: 'infinipedia-fork-v1',
  author: 'A. García',
  parent: 'test-proposal',
  passage: 0,
  source: 'https://example.org/paper',
  wording: 'Pluto orbits the Sun.',
  publicKey: keys.publicKey.export({ format: 'jwk' }).x,
};

function signed(fields) {
  const bytes = Buffer.from(JSON.stringify(fields));
  return [bytes.toString('base64url'), sign(null, bytes, keys.privateKey).toString('base64url')].join('.');
}

test('a recipient can verify the signed edit from its link alone', async () => {
  assert.deepEqual(await verifyFork(signed(record), record.parent, 0), record);
});

test('the signature covers the author, wording, citation and public key', async () => {
  const signature = signed(record).split('.')[1];
  for (const field of ['author', 'wording', 'source', 'publicKey']) {
    const value = field === 'publicKey' ? generateKeyPairSync('ed25519').publicKey.export({ format: 'jwk' }).x : record[field] + 'x';
    const changed = Buffer.from(JSON.stringify({ ...record, [field]: value })).toString('base64url');
    await assert.rejects(verifyFork(changed + '.' + signature, record.parent, 0));
  }
});

test('an authentic edit belongs to one proposal and passage', async () => {
  const link = signed(record);
  await assert.rejects(verifyFork(link, 'different-proposal', 0));
  await assert.rejects(verifyFork(link, record.parent, 1));
});

test('malformed links and unusable citations are rejected before display', async () => {
  for (const token of ['', signed(record).slice(0, -3), 'x'.repeat(25000)]) {
    await assert.rejects(verifyFork(token, record.parent, 0));
  }
  for (const source of ['relative/path', 'https:relative', 'data:text/plain,sample', 'https://name:password@example.org']) {
    await assert.rejects(verifyFork(signed({ ...record, source }), record.parent, 0));
  }
});

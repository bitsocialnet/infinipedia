// Append sourced leads to a signed index on the editor's machine. See docs/planetary-desk.md.
import { createPrivateKey, createPublicKey, sign } from 'node:crypto';
import { open, readFile, rename, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { canonicalJson, cidOf } from '../src/lib/cid.ts';
import { baselineHeads, maxEditionBytes, validateEdit, verifyEdition } from '../src/lib/edition.ts';

async function edit(keyFile, indexFile, draftFile) {
  const key = createPrivateKey(await readFile(keyFile));
  if (key.asymmetricKeyType !== 'ed25519') throw new Error('Expected an Ed25519 private key.');
  const publicKey = createPublicKey(key).export({ format: 'jwk' }).x;
  const drafts = JSON.parse(await readFile(draftFile, 'utf8'));
  if (!Array.isArray(drafts) || !drafts.length) throw new Error('Provide a JSON array of edits.');
  const lock = await open(indexFile + '.lock', 'wx', 0o600);
  const temp = indexFile + '.' + process.pid + '.tmp';
  try {
    let revisions = [];
    const heads = await baselineHeads();
    let previous;
    try {
      previous = await readFile(indexFile, 'utf8');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    if (previous !== undefined) {
      const verified = await verifyEdition(JSON.parse(previous), publicKey);
      revisions = [...verified.document.index.revisions];
      for (const entry of verified.entries) heads.set(entry.title, entry.cid);
    }
    const editedTitles = new Set();
    for (const { title, lead, summary, sources, parent } of drafts) {
      const draft = { title, lead, summary, sources };
      validateEdit(draft);
      const head = heads.get(title);
      const needsParent = previous !== undefined && !editedTitles.has(title);
      if ((needsParent || parent !== undefined) && parent !== head) throw new Error('Provide the current parent CID for ' + title);
      const record = { ...draft, parent: head, createdAt: new Date().toISOString() };
      heads.set(title, await cidOf(record));
      revisions.push(record);
      editedTitles.add(title);
    }
    const index = { format: 'infinipedia-planetary-v1', revisions };
    const signature = sign(null, Buffer.from(canonicalJson(index)), key).toString('base64url');
    const doc = { index, signature };
    await verifyEdition(doc, publicKey);
    const json = JSON.stringify(doc, null, 2) + '\n';
    if (Buffer.byteLength(json) > maxEditionBytes) throw new Error('Edition is too large to share.');
    const file = await open(temp, 'wx');
    try {
      await file.writeFile(json);
    } finally {
      await file.close();
    }
    await rename(temp, indexFile);
    for (const [title, cid] of heads) console.log(title, cid);
  } finally {
    await rm(temp, { force: true });
    await lock.close();
    await rm(indexFile + '.lock');
  }
}

try {
  const args = process.argv.slice(2);
  if (args.length !== 3) throw new Error('Usage: node scripts/planetary-edit.mjs PRIVATE_KEY INDEX.json EDITS.json');
  await edit(...args.map((path) => resolve(path)));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

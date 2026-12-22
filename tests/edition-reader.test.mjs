import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import { canonicalJson, cidOf } from '../src/lib/cid.ts';

test('one follow picks up independent publisher revisions and keeps the last verified issue offline', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'infinipedia-editor-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const key = generateKeyPairSync('ed25519');
  const keyFile = join(dir, 'desk.pem');
  await writeFile(keyFile, key.privateKey.export({ format: 'pem', type: 'pkcs8' }), { mode: 0o600 });
  const identity = join(dir, 'identity.json');
  await writeFile(identity, JSON.stringify({ publicKey: key.publicKey.export({ format: 'jwk' }).x, ipns: 'local-test-publisher' }));
  const seed = JSON.parse(await readFile(new URL('../public/editions/planetary-desk.json', import.meta.url), 'utf8'));
  const baseline = JSON.parse(await readFile(new URL('../src/data/baseline/ceres.json', import.meta.url), 'utf8'));
  const ceres = seed.index.revisions.find((edit) => edit.title === baseline.title);
  ceres.lead = baseline.text.split('\n\n')[0];
  ceres.sources[0].label = 's'.repeat(120);
  seed.signature = sign(null, Buffer.from(canonicalJson(seed.index)), key.privateKey).toString('base64url');
  const file = join(dir, 'edition.json');
  await writeFile(file, JSON.stringify(seed));
  let responseOverride;
  const publisher = createServer(async (_request, response) => {
    response.setHeader('Access-Control-Allow-Origin', '*');
    response.setHeader('Content-Type', 'application/json');
    if (responseOverride === null) {
      response.writeHead(503).end();
      return;
    }
    response.end(responseOverride ?? (await readFile(file)));
  });
  await new Promise((done) => publisher.listen(0, '127.0.0.1', done));
  t.after(() => new Promise((done) => publisher.close(done)));
  const outDir = join(dir, 'build');
  const publisherUrl = `http://127.0.0.1:${publisher.address().port}/edition.json`;
  const config = {
    logLevel: 'error',
    build: { outDir },
    resolve: { alias: [{ find: '../data/planetary-identity.json', replacement: identity }] },
    define: { 'import.meta.env.VITE_PLANETARY_EDITION_URL': JSON.stringify(publisherUrl) },
  };
  await build(config);
  await writeFile(join(outDir, 'editions/planetary-desk.json'), JSON.stringify(seed));
  const server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  // Offline retention and concurrent updates must also work in readers without Web Locks.
  await context.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined }));
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const origin = server.resolvedUrls.local[0];
  await page.goto(origin);
  await page.getByRole('button', { name: 'Follow Planetary Desk' }).click();
  await page.getByRole('link', { name: 'Manage your Planetary Desk subscription' }).click();
  await page.getByText(/Up to date with the publisher/).waitFor();
  for (const edit of seed.index.revisions) {
    await page.getByRole('link', { name: 'Infinipedia home' }).click();
    await page.locator('.contested a').filter({ hasText: edit.title }).click();
    await page.getByText('The version published by Planetary Desk', { exact: true }).waitFor();
    await page.getByText(edit.lead, { exact: true }).waitFor();
    assert.equal(await page.locator('.edition-sources a').count(), edit.sources.length);
    if (edit === ceres) {
      await t.test('a long source label fits on a narrow screen', async () => {
        assert(
          await page
            .locator('.edition-sources a')
            .first()
            .evaluate((link) => link.getBoundingClientRect().right <= document.documentElement.clientWidth),
        );
      });
      await t.test('a citation-only change is visible alongside matching paragraphs', async () => {
        await page.getByRole('link', { name: 'Compare versions' }).click();
        await page.getByRole('button', { name: /matching paragraphs/ }).click();
        assert.equal(await page.locator('.edition-sources a').count(), ceres.sources.length);
      });
    }
  }

  await page.getByRole('link', { name: 'Groups you follow', exact: true }).click();
  await page.getByText(/Up to date with the publisher/).waitFor();
  const lead = 'Ceres is a dwarf planet in the main asteroid belt. Its gravity gives it a nearly round shape.';
  const draft = join(dir, 'changes.json');
  await writeFile(
    draft,
    JSON.stringify([
      { ...ceres, parent: await cidOf(ceres), lead: 'Ceres is a dwarf planet in the main asteroid belt.', summary: 'Specify the location of Ceres.' },
      { title: ceres.title, sources: ceres.sources, lead, summary: 'Clarify the shape criterion.' },
    ]),
  );
  const command = [resolve('scripts/planetary-edit.mjs'), keyFile, file, draft];
  execFileSync(process.execPath, command, { cwd: dir });
  const accepted = await readFile(file, 'utf8');
  assert.throws(() => execFileSync(process.execPath, command, { cwd: dir, stdio: 'pipe' }), /current parent CID/);
  assert.equal(await readFile(file, 'utf8'), accepted);
  await t.test('two tabs cannot overwrite the latest saved issue with an older response', async (subtest) => {
    const latest = JSON.parse(accepted);
    const index = { ...latest.index, revisions: latest.index.revisions.slice(0, -1) };
    const middle = { index, signature: sign(null, Buffer.from(canonicalJson(index)), key.privateKey).toString('base64url') };
    await page.route(publisherUrl, (route) => route.fulfill({ json: middle, headers: { 'Access-Control-Allow-Origin': '*' } }));
    subtest.after(() => page.unroute(publisherUrl));

    // Pause after this tab has read the earlier cache, then let another reader commit the newest issue.
    await page.evaluate((cachedIndex) => {
      const verify = crypto.subtle.verify.bind(crypto.subtle);
      crypto.subtle.verify = async (...args) => {
        if (new TextDecoder().decode(args[3]) === cachedIndex) {
          crypto.subtle.verify = verify;
          await new Promise((resume) => {
            window.resumeVerification = resume;
          });
        }
        return verify(...args);
      };
      window.addEventListener('storage', (event) => event.stopImmediatePropagation(), { capture: true, once: true });
    }, canonicalJson(seed.index));
    await page.getByRole('button', { name: 'Check for updates' }).click();
    await page.waitForFunction(() => typeof window.resumeVerification === 'function');
    const peer = await context.newPage();
    try {
      await peer.goto(origin + '#/groups');
      await peer.getByText(/Up to date with the publisher\. Latest edit: Clarify the shape criterion\./).waitFor();
    } finally {
      await peer.close();
      await page.evaluate(() => window.resumeVerification());
    }
    await page.getByText(/Showing the last verified edition\. Latest edit: Clarify the shape criterion\./).waitFor();
  });

  const home = page.getByRole('link', { name: 'Infinipedia home' });
  await home.click();
  await page.locator('.contested a').filter({ hasText: ceres.title }).click();
  await page.getByText(lead, { exact: true }).waitFor();
  await page.getByRole('link', { name: 'Compare versions' }).click();
  assert.match(await page.locator('.compare-change').first().innerText(), /main asteroid belt/);
  await page.getByRole('link', { name: 'History', exact: true }).click();
  await page.getByText('Clarify the shape criterion.', { exact: false }).waitFor();
  assert.equal(await page.getByText(/Verified in the group’s signed index/).count(), 3);

  const forged = JSON.parse(accepted);
  forged.index.revisions.at(-1).lead = 'A modified unsigned paragraph.';
  for (const badHead of [JSON.stringify(forged), JSON.stringify(seed), null]) {
    responseOverride = badHead;
    await page.goto(origin + '#/groups');
    await page.reload();
    await page.getByText(/Showing the last verified edition\./).waitFor();
    await home.click();
    await page.locator('.contested a').filter({ hasText: ceres.title }).click();
    await page.getByText(lead, { exact: true }).waitFor();
  }
  await t.test('rate limits keep the verified issue and stop requests across navigation, focus and reload', async (subtest) => {
    let requests = 0;
    await page.clock.install();
    await page.route(publisherUrl, (route) => {
      requests++;
      const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Expose-Headers': 'Retry-After', 'Retry-After': '120' };
      return requests === 1 ? route.fulfill({ status: 429, headers, body: '' }) : route.fulfill({ headers, body: accepted });
    });
    subtest.after(() => page.unroute(publisherUrl));
    await page.getByRole('link', { name: 'Groups you follow', exact: true }).click();
    const check = page.getByRole('button', { name: 'Check for updates' });
    await check.click();
    await page.getByText(/Gateway rate limit/).waitFor();
    assert.equal(await check.isDisabled(), true);
    await home.click();
    await page.locator('.contested a').filter({ hasText: ceres.title }).click();
    await page.getByText(lead, { exact: true }).waitFor();
    await page.getByRole('link', { name: 'Groups you follow', exact: true }).click();
    await page.reload();
    await page.getByText(/Gateway rate limit/).waitFor();
    await page.clock.fastForward(61000);
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    assert.equal(await check.isDisabled(), true);
    assert.equal(requests, 1);
    await page.clock.fastForward(60000);
    await check.click();
    await page.getByText(/Up to date with the publisher/).waitFor();
    assert.equal(requests, 2);
  });
  await page.getByRole('link', { name: 'Groups you follow', exact: true }).click();
  await page.getByRole('button', { name: 'Unfollow Planetary Desk' }).click();
  await home.click();
  await page.locator('.contested a').filter({ hasText: ceres.title }).click();
  await page.getByText('The Wikipedia baseline', { exact: true }).waitFor();
});

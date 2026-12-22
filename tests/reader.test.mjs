import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright';
import { build, preview } from 'vite';

const tea = (lead) => `<div class="mw-parser-output">
  <table class="infobox"><tr><th>Type</th><td>Drink</td></tr></table>
  <p><b>Tea</b> is ${lead}.</p>
  <div class="mw-heading"><h2 id="Preparation">Preparation</h2></div>
  <p>Steep leaves in <a href="/wiki/Water">water</a>.<sup class="reference"><a href="#cite_note-1"><span>[</span>1<span>]</span></a></sup></p>
  <p>It can also be served cold.</p>
  <ol class="references"><li id="cite_note-1"><span class="reference-text"><cite><a href="https://example.org/tea">A guide to tea</a></cite>.</span></li></ol>
  <script>window.testSideEffect = true</script>
  <style>body{display:none}</style>
  <p>More <a href="javascript:void(0)">books</a>.</p></div>`;

test('a reader can edit an arbitrary passage and another reader can continue from the shared link', async (t) => {
  const outDir = await mkdtemp(join(tmpdir(), 'infinipedia-reader-'));
  t.after(() => rm(outDir, { recursive: true, force: true }));
  const config = { logLevel: 'error', build: { outDir } };
  await build(config);
  const server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.close());
  const origin = server.resolvedUrls.local[0];
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const pageErrors = [];
  let revision = 42;
  const loaded = [];
  async function reader() {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(5000);
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.route('https://en.wikipedia.org/**', async (route) => {
      const params = new URL(route.request().url()).searchParams;
      if (params.get('action') === 'opensearch') return route.fulfill({ json: ['Te', ['Tea']] });
      const revid = Number(params.get('oldid')) || revision;
      loaded.push(revid);
      if (params.get('page') === 'Water') return route.fulfill({ json: { parse: { title: 'Water', revid: 9, text: '<p>Water is a substance.</p>' } } });
      return route.fulfill({ json: { parse: { title: 'Tea', revid, text: tea(revid === 42 ? 'a drink' : 'a different drink') } } });
    });
    return page;
  }
  const a = await reader();
  await a.goto(origin);
  await a.getByRole('combobox').fill('https://en.wikipedia.org/wiki/Tea');
  await a.getByRole('combobox').press('Enter');
  await a.getByRole('heading', { name: 'Tea', exact: true }).waitFor();
  await a.getByRole('link', { name: 'water', exact: true }).waitFor();
  assert.equal(await a.locator('a[href^="javascript:"]').count(), 0);
  assert.equal(await a.evaluate(() => window.testSideEffect), undefined);
  assert.equal(await a.locator('.citation').count(), 1);
  await a.getByRole('button', { name: 'Reference 1', exact: true }).click();
  assert.equal(await a.getByRole('link', { name: 'A guide to tea' }).getAttribute('href'), 'https://example.org/tea');
  await a.getByRole('button', { name: 'Write a version', exact: true }).click();
  await a.getByRole('button', { name: /Steep leaves in water/ }).click();
  assert.equal(await a.getByLabel('Your wording').inputValue(), 'Steep leaves in water.');
  const edit = async (page, author, wording) => {
    await page.getByLabel('Your wording').fill(wording);
    await page.getByLabel('Why change it?').fill('Give more detail.');
    await page.getByLabel('Source URL').fill('https://example.org/tea');
    await page.getByLabel('Display name').fill(author);
    await page.getByRole('button', { name: 'Sign and create link' }).click();
    await page.locator('.version-page > .fork-wording').filter({ hasText: wording }).waitFor();
    await page.getByRole('button', { name: 'Copy link', exact: true }).waitFor();
    assert.match(page.url(), /#\/v\//);
    return page.url();
  };
  const link = await edit(a, 'Tara', 'Steep leaves in hot water.');
  await a.getByRole('link', { name: 'Library', exact: true }).click();
  await a.reload();
  await a.getByRole('link', { name: /Tea/ }).first().click();
  await a.waitForURL(link);
  revision = 43;
  const b = await reader();
  await b.goto(link);
  await b.getByText('Steep leaves in hot water.', { exact: true }).first().waitFor();
  await b.getByText(/Original passage confirmed/).waitFor();
  assert.equal(loaded.at(-1), 42);
  await b.getByText('Read in context', { exact: true }).click();
  await b.getByText('Tea is a drink.', { exact: true }).waitFor();
  await b.getByRole('button', { name: 'Build on this version' }).click();
  assert.equal(await b.getByLabel('Your wording').inputValue(), 'Steep leaves in hot water.');
  const next = await edit(b, 'Lee', 'Steep tea leaves in hot water.');
  assert.notEqual(next, link);
  const c = await reader();
  await c.route('https://en.wikipedia.org/**', (route) => route.abort());
  await c.goto(next);
  await c.getByText('Steep tea leaves in hot water.', { exact: true }).first().waitFor();
  await c.getByText(/Could not confirm the original/).waitFor();
  await c.getByText(/Earlier versions/).click();
  await c.getByText('Steep leaves in hot water.', { exact: true }).first().waitFor();
  await c.goto(next.slice(0, -5));
  await c.getByRole('heading', { name: 'This link could not be verified' }).waitFor();
  assert.equal(await c.locator('.fork-source').count(), 0);
  await t.test('when storage stalls, signing with a separate identity requires an explicit choice', async () => {
    const ephemeral = await reader();
    await ephemeral.clock.install();
    await ephemeral.addInitScript(() => {
      // Simulate a browser whose key store never finishes cloning CryptoKey objects.
      window.Worker = class {
        postMessage() {}
        terminate() {}
      };
    });
    await ephemeral.goto(link);
    await ephemeral.getByRole('button', { name: 'Build on this version' }).click();
    await ephemeral.getByLabel('Your wording').fill('Tea leaves can be steeped in water.');
    await ephemeral.getByLabel('Source URL').fill('https://example.org/tea');
    await ephemeral.getByLabel('Why change it?').fill('Clarify the subject.');
    await ephemeral.getByLabel('Display name').fill('Sam');
    await ephemeral.getByRole('button', { name: 'Sign and create link' }).click();
    await ephemeral.getByText('Signing…', { exact: true }).waitFor();
    await ephemeral.clock.fastForward(5100);
    await ephemeral.getByRole('button', { name: 'Sign for this tab' }).waitFor({ timeout: 10000 });
    assert.equal(ephemeral.url(), link);
    await ephemeral.getByRole('button', { name: 'Sign for this tab' }).click();
    await ephemeral.getByText(/Signed with a temporary key/).waitFor();
    assert.notEqual(ephemeral.url(), link);
    await ephemeral.close();
  });
  await t.test('a live article can be reached from a pinned excerpt and internal links use the local reader', async () => {
    await a.goto(origin + '#/wiki/Pluto');
    await a.getByText('The Wikipedia baseline', { exact: true }).waitFor();
    await a.getByRole('link', { name: 'Read full Wikipedia article' }).click();
    await a.getByRole('link', { name: 'water', exact: true }).click();
    await a.getByText('Water is a substance.').waitFor();
    assert.match(a.url(), /#\/wiki\/Water/);
  });
  assert.deepEqual(pageErrors, []);
});

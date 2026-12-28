import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import { cardHash } from '../scripts/pages/cards.ts';
import { readerCard, sitePages } from '../scripts/pages/index.ts';
import { renderPage } from '../scripts/pages/layout.ts';
import { citedSources } from '../src/data/cited-sources.ts';
import { models, tests } from '../src/data/models.ts';
import { modelCount, modelsPath, openSourceAi, siteOrigin } from '../src/site.ts';
import { openSite } from './browser.mjs';

const pages = sitePages();
const json = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));

test('every page has its own address, title and preview, and links only to pages that exist', async () => {
  const paths = new Set(['', ...pages.map(({ path }) => path)]);
  assert.equal(paths.size, pages.length + 1);
  assert.equal(new Set(pages.map(({ title }) => title)).size, pages.length);
  for (const page of pages) {
    const text = renderPage(page, { styles: ['s.css'], logo: 'logo.svg' });
    assert.ok(page.description.length > 40 && page.description.length < 400, page.path + ' description');
    assert.ok(text.includes(`<link rel="canonical" href="${siteOrigin}/${page.path}" />`), page.path);
    assert.ok(text.includes(`content="${siteOrigin}/cards/${page.card.file}.png"`), page.path);
    for (const [, href] of text.matchAll(/<a [^>]*?href="([^"]*)"/g)) {
      if (/^(https:|#)/.test(href)) continue;
      const target = new URL(href.replaceAll('&amp;', '&'), 'https://site.test/' + page.path);
      assert.ok(paths.has(target.pathname.slice(1)), `${page.path} links to ${href}`);
    }
  }
});

test('preview images match the pages they describe', async () => {
  const drawn = await json('../src/data/cards.json');
  for (const page of [readerCard, ...pages]) {
    assert.equal(drawn[page.card.file], cardHash(page), page.card.file + ' changed. Run corepack yarn cards');
    await access(new URL(`../public/cards/${page.card.file}.png`, import.meta.url));
  }
});

test('the model comparison agrees with its own facts', async () => {
  assert.equal(models.length, modelCount);
  const count = (id) => models.filter(tests[id]).length;
  const overview = pages.find(({ path }) => path === modelsPath);
  for (const id of ['maker', 'license', 'recipe']) assert.match(overview.description, new RegExp('\\b' + count(id) + '\\b'));
  // The recipe test is stricter than the license test, never different in kind.
  assert.ok(models.filter(tests.recipe).every(tests.license));
  const checks = await json('../src/data/source-checks.json');
  const unchecked = citedSources().filter(({ url, passage }) => !checks[url + ' ' + passage]);
  assert.deepEqual(unchecked, [], 'Run corepack yarn check:sources --write');
});

test('the AI model pages and the points of view page lead to the community about them', async (t) => {
  const { origin, browser } = await openSite(t);
  const page = await browser.newPage();
  const community = '#/group/' + openSourceAi.address;
  await page.goto(origin + '#/groups');
  const link = page.getByRole('link', { name: openSourceAi.name });
  assert.ok((await link.getAttribute('href')).endsWith(community));
  await page.evaluate((id) => localStorage.setItem('infinipedia:follows', JSON.stringify([id])), 'community-' + openSourceAi.address);
  await page.reload();
  await page.getByLabel('Community address').waitFor();
  assert.equal(await page.locator('.open-group a').count(), 0, 'an added community is not offered again');
  for (const { path } of pages.filter(({ path }) => path === modelsPath || models.some(({ slug }) => path === `q/${slug}/`))) {
    await page.goto(origin + path);
    assert.ok((await page.getByRole('link', { name: 'Suggest a change' }).first().getAttribute('href')).endsWith(community), path);
  }
});

test('question pages work without JavaScript under the deployed security policy', async (t) => {
  const { origin, browser } = await openSite(t);
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  page.on('response', (response) => response.status() >= 400 && problems.push(response.url()));
  await page.goto(origin);
  await page.getByRole('link', { name: 'articles with more than one point of view' }).click();
  await page
    .locator('main')
    .getByRole('link', { name: /Which AI models are open source/ })
    .click();
  const row = page.getByRole('row').filter({ hasText: 'gpt-oss' });
  const answers = async () => (await row.locator('td').first().innerText()).trim();
  await page.getByText('The maker’s word').click();
  assert.equal(await answers(), 'No');
  await page.getByText('The license', { exact: true }).click();
  assert.equal(await answers(), 'Yes');
  await page.getByText('The whole recipe').click();
  assert.equal(await answers(), 'No');
  await page.getByRole('link', { name: 'gpt-oss' }).click();
  await page.getByRole('heading', { name: 'Is gpt-oss open source?' }).waitFor();
  await page.getByRole('link', { name: 'Our editorial rules' }).click();
  await page.getByRole('heading', { name: 'Our editorial rules' }).waitFor();
  assert.deepEqual(problems, []);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { guides } from '../src/data/guides.ts';
import { openSite } from './browser.mjs';

test('each guide is distinct, sourced, and has a related question', () => {
  assert.equal(guides.length, 20);
  for (const key of ['title', 'slug', 'question']) assert.equal(new Set(guides.map((guide) => guide[key])).size, guides.length);
  for (const guide of guides) {
    assert.match(guide.slug, /^[a-z0-9-]+$/);
    assert.ok(
      guides.some((other) => other !== guide && guide.topic === other.topic),
      guide.slug,
    );
    assert.equal(new Set(guide.sides.map((side) => side.source.url)).size, 2);
    for (const side of guide.sides) assert.equal(new URL(side.source.url).protocol, 'https:');
  }
});

test('discover a question and follow the editors across articles', async (t) => {
  const { origin, browser } = await openSite(t);
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(4000);
  const guide = guides.find((g) => g.slug === 'llama');
  let attempts = 0;
  const api = async (route) => {
    const params = new URL(route.request().url()).searchParams;
    const title = params.get('page') ?? guide.title;
    if (title === 'Timeout' && ++attempts < 4) return route.fulfill({ status: 503, body: 'Busy' });
    return route.fulfill({
      json: {
        parse: {
          title,
          revid: 321,
          text: '<p>Original opening for ' + title + '.</p><h2 id="Context">Context</h2><p>Read the <a href="/wiki/Documentation">documentation</a>.</p>',
        },
      },
    });
  };
  await page.route('https://en.wikipedia.org/**', api);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (url) => {
          window.copied = url;
        },
      },
    });
  });
  const checkWidth = async (width) => {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, page.url() + ' overflows at ' + width);
  };
  await t.test('a failed import stops after one request and the reader can retry', async () => {
    await page.goto(origin + '#/wiki/Timeout');
    await page.locator('.status h1,.article-header h1').first().waitFor();
    assert.equal(attempts, 1);
    await page.getByText(/HTTP 503/).waitFor();
    await page.getByRole('button', { name: 'Try again' }).click();
    await page.getByText(/HTTP 503/).waitFor();
    assert.equal(attempts, 2);
  });
  await page.goto(origin);
  await page.getByRole('button', { name: 'IAU definition' }).click();
  await page.locator('h1 ins').waitFor();
  await page.getByRole('button', { name: 'Geophysical proposal' }).click();
  await page.locator('h1 del').waitFor();
  for (const width of [320, 360, 768, 820, 821, 980, 1280, 390]) await checkWidth(width);
  await page.getByRole('link', { name: 'Why do they disagree?' }).click();
  await page.locator('.comparison-quote del').waitFor();
  assert.ok(
    await page
      .locator('.source-note a')
      .first()
      .evaluate((a) => a.getBoundingClientRect().bottom < innerHeight),
  );
  await page.getByRole('link', { name: 'Discover', exact: true }).click();
  await t.test('skip to content focuses the main area without changing the hash route', async () => {
    await page.getByRole('heading', { name: 'Discover', exact: true }).waitFor();
    const url = page.url();
    await page.getByRole('link', { name: 'Skip to content' }).press('Enter');
    assert.equal(page.url(), url);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'content');
  });
  await page.getByRole('button', { name: 'Technology' }).click();
  await page.getByLabel('Filter questions').fill('Llama');
  await page.getByText('1 question', { exact: true }).waitFor();
  await page.locator('.question-list a').click();
  await page.getByRole('heading', { name: guide.question, exact: true }).waitFor();
  assert.deepEqual(
    await page.locator('.two-readings a').evaluateAll((links) => links.map((a) => a.href)),
    guide.sides.map((s) => s.source.url),
  );
  await checkWidth(320);
  await page.getByRole('button', { name: 'Follow Infinipedia Guides' }).click();
  await page.getByRole('link', { name: 'Compare with Wikipedia' }).click();
  await page.locator('.compare-change').first().waitFor();
  assert.equal(await page.locator('.compare-change').count(), 1);
  await page.getByRole('button', { name: 'Copy comparison link' }).click();
  assert.equal(await page.evaluate(() => window.copied), origin + '#/wiki/Llama_(language_model)/compare?a=baseline&b=guides');
  await page.getByRole('link', { name: 'History', exact: true }).click();
  await page.getByText(/This revision is unsigned/).waitFor();
  await page.getByRole('link', { name: 'Read', exact: true }).click();
  await page.getByText(guide.lead, { exact: true }).waitFor();
  await page.getByRole('link', { name: 'documentation' }).waitFor();
  await page.getByRole('button', { name: 'Show the difference' }).click();
  await page
    .locator('#gloss-0')
    .getByText(/Original opening for/)
    .first()
    .waitFor();
  assert.equal(await page.evaluate(() => document.activeElement.id), 'passage-0');
  await checkWidth(1120);
  await page.getByText('Contents', { exact: true }).waitFor();
  await page.goto(origin + '#/wiki/Linux');
  await page.getByText(guides.find((g) => g.title === 'Linux').lead, { exact: true }).waitFor();
  await page.goto(origin + '#/wiki/Pluto');
  await page.getByRole('link', { name: 'Read full Wikipedia article' }).click();
  await page.getByText('Original opening for Pluto.', { exact: true }).waitFor();
  await page.locator('.rail-item').filter({ hasText: 'Infinipedia Guides' }).click();
  assert.match(page.url(), /full=1/);
  await page.getByRole('link', { name: 'Compare versions' }).click();
  assert.match(page.url(), /full=1/);
  await page.getByRole('link', { name: 'Write a version', exact: true }).click();
  await page.getByRole('button', { name: guides[0].lead }).waitFor();
  assert.deepEqual(errors, []);
});

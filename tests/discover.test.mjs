import assert from 'node:assert/strict';
import test from 'node:test';
import { guides } from '../src/data/guides.ts';
import { sourceLink } from '../src/lib/source-text.ts';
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

test('a newcomer finds a question, switches point of view and compares', async (t) => {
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
  const picker = page.getByRole('button', { name: /points of view/ });
  const view = (name) => page.locator('.view-menu').getByRole('link', { name });
  await page.goto(origin);
  await page.getByText(/Pluto is a dwarf planet/).waitFor();
  await page.getByRole('button', { name: 'A planet', exact: true }).click();
  await page.getByText(/Pluto is a planet/).waitFor();
  for (const width of [320, 360, 768, 820, 821, 980, 1280, 390]) await checkWidth(width);

  await t.test('the example opens the same point of view over the current Wikipedia text', async () => {
    await page.getByRole('link', { name: 'Read the article' }).click();
    await page.getByText('Point of view: A planet.').waitFor();
    assert.equal(await page.getByText('Original opening for Pluto.').count(), 0);
    await page.getByRole('link', { name: 'documentation' }).waitFor();
    await picker.click();
    await page.getByText('Is Pluto a planet?', { exact: true }).waitFor();
    assert.equal(await page.locator('.view-menu [aria-current]').innerText(), 'A planet\nBy Planetary Desk, written with AI');
    await view(/^Wikipedia/).click();
    await page.getByText('Original opening for Pluto.', { exact: true }).waitFor();
    await page.getByText('From Wikipedia, the free encyclopedia').waitFor();
  });

  await page.locator('.topbar').getByRole('link', { name: 'Browse', exact: true }).click();
  await t.test('skip to content focuses the main area without changing the hash route', async () => {
    await page.getByRole('heading', { name: 'Articles with more than one point of view', exact: true }).waitFor();
    const url = page.url();
    await page.getByRole('link', { name: 'Skip to content' }).press('Enter');
    assert.equal(page.url(), url);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'content');
  });
  assert.equal(await page.locator('.subjects li a').count(), guides.length);
  await page.getByRole('link', { name: guide.question, exact: true }).click();
  await page.getByRole('heading', { name: guide.question, exact: true }).waitFor();
  assert.deepEqual(
    await page.locator('.two-readings .source-line a').evaluateAll((links) => links.map((a) => a.href)),
    guide.sides.map((s) => sourceLink(s.source)),
  );
  await checkWidth(320);
  await page.getByRole('link', { name: 'Read the article from this point of view' }).first().click();
  await page.getByText(guide.sides[0].opening, { exact: true }).waitFor();
  await page.getByText(`Point of view: ${guide.sides[0].label}.`).waitFor();
  assert.equal(await page.locator('.passage-own').count(), 1, 'Only the paragraph that differs is highlighted');

  await page.locator('.origin').getByRole('link', { name: 'Compare' }).click();
  await page.locator('.compare-body .pair').waitFor();
  assert.equal(await page.locator('.compare-body .pair').count(), 1);
  await page.getByRole('combobox', { name: 'Point of view on the left' }).selectOption({ label: guide.sides[1].label });
  await page.getByText(guide.sides[1].opening, { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Copy link' }).click();
  assert.equal(await page.evaluate(() => window.copied), origin + '#/wiki/Llama_(language_model)/compare?a=side-2&b=side-1');
  await page.getByRole('link', { name: 'History', exact: true }).click();
  await page.getByRole('heading', { name: 'Changes by Infinipedia' }).waitFor();
  await page.getByRole('link', { name: 'Article', exact: true }).click();
  await picker.click();
  await view(/^Both sides/).click();
  await page.getByText(guide.lead, { exact: true }).waitFor();
  await checkWidth(1120);
  await page.getByText('Contents', { exact: true }).waitFor();

  await t.test('the point of view chosen to open first applies to every article it covers', async () => {
    await picker.click();
    await page.getByRole('link', { name: 'Choose which opens first' }).click();
    await page.getByRole('radio', { name: /^Both sides/ }).check();
    await page.goto(origin + '#/wiki/Linux');
    await page.getByText(guides.find((g) => g.title === 'Linux').lead, { exact: true }).waitFor();
    await page.goto(origin + '#/wiki/Tea');
    await page.getByText('Original opening for Tea.', { exact: true }).waitFor();
  });
  await page.getByRole('link', { name: 'Add a point of view' }).click();
  await page.getByRole('button', { name: 'Original opening for Tea.' }).waitFor();
  assert.deepEqual(errors, []);
});

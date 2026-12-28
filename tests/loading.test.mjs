import assert from 'node:assert/strict';
import test from 'node:test';
import { openSite } from './browser.mjs';

test('while an article loads, its title, its tabs and its shape are already there', { timeout: 60_000 }, async (t) => {
  const { origin, browser } = await openSite(t);
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  let answer;
  let asked = new Promise((resolve) => (answer = resolve));
  await context.route('https://en.wikipedia.org/**', async (route) => {
    await asked;
    const name = new URL(route.request().url()).searchParams.get('page') ?? 'Tea';
    const text = `<div class="mw-parser-output"><p><b>${name}</b> is a drink. See <a href="/wiki/Coffee">coffee</a>.</p></div>`;
    await route.fulfill({ json: { parse: { title: name, revid: 7, text } } });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const violations = [];
  page.on('console', (message) => /Content Security Policy/.test(message.text()) && violations.push(message.text()));

  async function isLoading(title) {
    await page.locator('.bone').first().waitFor();
    assert.equal(await page.locator('h1').innerText(), title);
    assert.ok(await page.getByRole('navigation', { name: 'Article views' }).getByRole('link', { name: 'History' }).isVisible());
    assert.match(await page.locator('.visually-hidden[role=status]').first().innerText(), new RegExp(title));
    assert.ok((await page.locator('.reading-area .bone, .article .bone, main .bone').count()) > 10);
  }
  await page.goto(origin + '#/wiki/Tea');
  await isLoading('Tea');
  const before = await page.locator('h1').boundingBox();
  answer();
  await page.getByText('Tea is a drink.').waitFor();
  assert.equal(await page.locator('.bone').count(), 0);
  assert.deepEqual(await page.locator('h1').boundingBox(), before, 'the title does not move when the text arrives');

  // The same from one article to the next, where React would otherwise keep showing the old one.
  asked = new Promise((resolve) => (answer = resolve));
  await page.getByRole('link', { name: 'coffee' }).click();
  await isLoading('Coffee');
  assert.equal(await page.getByText('Tea is a drink.').count(), 0);
  answer();
  await page.getByText('Coffee is a drink.').waitFor();
  assert.deepEqual(violations, []);
});

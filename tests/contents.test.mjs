import assert from 'node:assert/strict';
import test from 'node:test';
import { openSite, withoutWikipedia } from './browser.mjs';

test('an article keeps a navigable outline across points of view, on long pages and at phone sizes', async (t) => {
  const { origin, browser } = await openSite(t);
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  page.setDefaultTimeout(3500);
  await withoutWikipedia(page);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const outline = page.getByRole('navigation', { name: 'Article contents' });
  const button = (name) => outline.getByRole('button', { name, exact: true });
  const active = (name) => button(name).and(page.locator('[aria-current="location"]')).waitFor();
  await page.goto(origin + '#/wiki/Pluto');
  await active('Introduction');
  await button('History').click();
  await active('History');
  assert.equal(await page.evaluate(() => document.activeElement.querySelector('h2').textContent), 'History');
  assert((await outline.boundingBox()).y >= 0);
  await page.getByRole('button', { name: /points of view/ }).click();
  await page
    .locator('.view-menu')
    .getByRole('link', { name: /Both sides/ })
    .click();
  await page.getByText('Point of view: Both sides.').waitFor();
  await button('Discovery').click();
  await active('Discovery');
  await button('Introduction').click();
  await active('Introduction');
  assert.equal(await page.evaluate(() => scrollY), 0);

  const sections = Array.from({ length: 70 }, (_, i) => '<h2 id="Part_' + i + '">Part ' + i + '</h2><p>' + 'A paragraph. '.repeat(60) + '</p>').join('');
  await page.route('https://en.wikipedia.org/**', (route) => route.fulfill({ json: { parse: { title: 'Long article', revid: 24, text: '<p>A lead.</p>' + sections } } }));
  await page.goto(origin + '#/wiki/Long_article?section=Part_45');
  await active('Part 45');
  const position = await button('Part 45').boundingBox();
  assert(position.y > 0 && position.y + position.height < 760);
  await page.evaluate(() => window.scrollBy(0, -600));
  await page.waitForFunction(() => document.querySelector('.contents-links [aria-current]')?.textContent !== 'Part 45');
  await page.setViewportSize({ width: 390, height: 670 });
  const toggle = button('Contents');
  await page.locator('.contents-links').waitFor({ state: 'hidden' });
  assert((await toggle.boundingBox()).y >= 0);
  await toggle.click();
  await page.keyboard.press('Escape');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  await toggle.click();
  await button('Part 20').click();
  await page.locator('.contents-links').waitFor({ state: 'hidden' });
  const target = await page.locator('.passage:focus').boundingBox();
  const rail = await page.locator('.rail').boundingBox();
  assert.equal(await page.locator('.passage:focus h2').textContent(), 'Part 20');
  assert(rail.y >= 0 && target.y >= rail.y + rail.height, JSON.stringify({ rail, target }));
  await toggle.click();
  await active('Part 20');
  await page.locator('main').click({ position: { x: 1, y: 1 } });
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  assert.deepEqual(errors, []);
});

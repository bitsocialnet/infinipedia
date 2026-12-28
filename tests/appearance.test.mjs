import assert from 'node:assert/strict';
import test from 'node:test';
import { openSite, withoutWikipedia } from './browser.mjs';

test('appearance follows the OS, remembers overrides, and keeps the page still while its menu opens', async (t) => {
  const { origin, browser } = await openSite(t);
  const page = await browser.newPage({ viewport: { width: 1440, height: 780 }, colorScheme: 'light' });
  await withoutWikipedia(page);
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(origin + '#/wiki/Pluto');
  const menu = page.locator('#appearance-menu');
  const prose = page.locator('.passage-text > p').first();
  const radio = (name) => page.getByRole('radio', { name, exact: true });
  const bg = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  const size = () => prose.evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
  const width = () => prose.evaluate((node) => node.getBoundingClientRect().width);
  const checkWidth = async (w) => {
    await page.setViewportSize({ width: w, height: 780 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), w);
  };
  const button = page.getByRole('button', { name: 'Appearance', exact: true });
  await prose.waitFor();
  assert.equal(await menu.isVisible(), false);
  const place = () => page.evaluate(() => ['.appearance-button', '.passage-text > p'].map((selector) => document.querySelector(selector).getBoundingClientRect().x));
  const before = await place();
  await button.click();
  await menu.waitFor();
  assert.deepEqual(await place(), before, 'Opening the menu must not move the text or the button');
  const initial = { color: await bg(), size: await size() };
  assert(await radio('Automatic').isChecked());
  await page.emulateMedia({ colorScheme: 'dark' });
  const dark = await bg();
  assert.notEqual(dark, initial.color);
  await radio('Light').check({ force: true });
  assert.equal(await bg(), initial.color);
  await radio('Dark').check({ force: true });
  await page.emulateMedia({ colorScheme: 'light' });
  assert.equal(await bg(), dark);
  await radio('Small').check({ force: true });
  assert((await size()) < initial.size);
  await radio('Large').check({ force: true });
  assert((await size()) > initial.size);
  for (const w of [1280, 1440, 1680]) {
    await checkWidth(w);
    const standard = await width();
    await radio('Wide').check({ force: true });
    assert((await width()) > standard, 'Wide must increase paragraph width at ' + w);
    await menu.getByRole('group', { name: 'Width' }).getByRole('radio', { name: 'Standard' }).check({ force: true });
  }
  await radio('Wide').check({ force: true });
  await page.locator('h1').click();
  assert.equal(await menu.isVisible(), false, 'A click elsewhere closes the menu');
  await page.reload();
  await prose.waitFor();
  await button.click();
  for (const name of ['Wide', 'Large', 'Dark']) assert(await radio(name).isChecked());
  await radio('Wide').press('Escape');
  assert.equal(await menu.isVisible(), false);
  assert(await button.evaluate((el) => document.activeElement === el));
  await button.click();
  for (const w of [1120, 821, 820, 390, 320]) {
    await checkWidth(w);
    const box = await menu.boundingBox();
    assert(box.x >= 0 && box.x + box.width <= w, 'The menu fits at ' + w);
  }
  await radio('Automatic').check({ force: true });
  assert.equal(await bg(), initial.color);
  assert.deepEqual(errors, []);
});

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { openSite } from './browser.mjs';

const edition = await readFile(new URL('../public/editions/planetary-desk.json', import.meta.url), 'utf8');

test('Planetary Desk updates from whichever host answers, and pauses when every one refuses', async (t) => {
  const { origin, browser } = await openSite(t);
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const asked = [];
  let working = /routing\.lol/;
  await context.route(/raw\.githubusercontent\.com|\/ipns\//, (route) => {
    const url = route.request().url();
    asked.push(url);
    const headers = { 'Access-Control-Allow-Origin': '*' };
    return working?.test(url) ? route.fulfill({ headers, body: edition }) : route.fulfill({ status: 429, headers, body: '' });
  });
  await page.goto(origin + '#/groups');
  const check = page.getByRole('button', { name: 'Check for updates' });
  const details = page.getByText('Planetary Desk updates', { exact: true });
  await details.click();
  await check.click();
  await page.getByText(/Up to date\./).waitFor();
  assert.match(asked[0], /raw\.githubusercontent\.com/);
  assert.ok(asked.length > 1 && asked.length <= 4);

  working = undefined;
  asked.length = 0;
  await check.click();
  await page.getByText(/Too many checks/).waitFor();
  assert.equal(asked.length, 4);
  assert.equal(await check.isDisabled(), true);
  await page.reload();
  await details.click();
  await check.click();
  await page.getByText(/Too many checks/).waitFor();
  assert.equal(asked.length, 4);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { openSite, withoutWikipedia } from './browser.mjs';

test('settings gathers reading, language and network choices, and every page ends with the same footer', async (t) => {
  const { origin, browser } = await openSite(t);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await withoutWikipedia(page);
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => /Content Security Policy/.test(message.text()) && errors.push(message.text()));
  await page.goto(origin + '#/wiki/Pluto');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('link', { name: 'All settings' }).click();
  await page.getByRole('heading', { name: 'Settings', level: 1 }).waitFor();
  assert.equal(await page.locator('#appearance-menu').isVisible(), false);
  const main = page.locator('main');
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('infinipedia:providers')));

  await t.test('a choice made here applies at once and survives a reload', async () => {
    await main.getByRole('radio', { name: 'Large' }).check({ force: true });
    assert.equal(await page.locator('html').getAttribute('data-text'), 'large');
    assert(await main.getByRole('radio', { name: 'Peer-to-peer, with web services as a backup' }).isChecked());
    await main.getByRole('radio', { name: 'Web services only' }).check();
    await page.reload();
    assert(await main.getByRole('radio', { name: 'Large' }).isChecked());
    assert(await main.getByRole('radio', { name: 'Web services only' }).isChecked());
    assert.equal((await saved()).route, 'services');
  });

  await t.test('a bad service address is refused, and a good one keeps the chosen route', async () => {
    await main.getByText('Service addresses').click();
    const gateways = main.getByLabel('IPFS gateways, one per line');
    await gateways.fill('http://gateway.example');
    await main.getByRole('button', { name: 'Save providers' }).click();
    await main.getByRole('alert').waitFor();
    assert.equal((await saved()).gateways.includes('http://gateway.example'), false);
    await gateways.fill('https://127.0.0.1:9');
    await main.getByLabel('Pubsub providers, one per line').fill('https://127.0.0.1:9');
    await main.getByRole('button', { name: 'Save providers' }).click();
    await main.getByText('Saved.', { exact: true }).waitFor();
    const { route, gateways: list } = await saved();
    assert.deepEqual([route, list], ['services', ['https://127.0.0.1:9']]);
  });

  await t.test('without direct connections the list says why it is empty', async () => {
    await main.getByText('Your connections').click();
    await main.getByText('Communities are coming through web services').waitFor();
    assert.equal(await main.locator('.peer-map').count(), 0);
  });

  await t.test('the reader and the plain pages share a footer', async () => {
    const links = () => page.locator('.footer a').evaluateAll((all) => all.map((link) => link.textContent.trim()));
    const reader = await links();
    assert(reader.includes('Powered by Bitsocial'));
    await page.goto(origin + 'about/');
    // Report a bug is a button in the reader, and a link where there is no JavaScript.
    assert.deepEqual(
      (await links()).filter((name) => name !== 'Report a bug'),
      reader,
    );
    assert(await page.locator('.powered-by img').evaluate((image) => image.complete && image.naturalWidth > 0));
    await page.getByRole('link', { name: 'Privacy' }).click();
    assert(await page.getByRole('heading', { name: 'Privacy' }).isVisible());
  });
  assert.deepEqual(errors, []);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { openSite, withoutWikipedia } from './browser.mjs';

const button = (page, name) => page.getByRole('button', { name, exact: true });

// Named here so a different VITE_FORGE_RPC_URL in the shell cannot change the build under test.
process.env.VITE_FORGE_RPC_URL = 'wss://accounts.example';

test('sign-up says why the service refused, with the day the connection has room again', async (t) => {
  const { origin, browser } = await openSite(t);
  const context = await browser.newContext({ locale: 'en-US', timezoneId: 'Europe/Rome' });
  await withoutWikipedia(context);
  const api = 'https://accounts.example/api';
  const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, authorization' };
  let refusal;
  await context.route('**/.well-known/bitsocial-account', (route) => route.fulfill({ json: { v: 1, api }, headers }));
  await context.route(api + '/**', (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (request.url().endsWith('/challenge')) return route.fulfill({ json: { challenge: 'signed-request', expiresAt: Date.now() + 30000 }, headers });
    const [status, body] = refusal;
    return route.fulfill({ status, json: { ...body, message: 'private' }, headers });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  await page.goto(origin + '#/wiki/Pluto');
  await button(page, 'Create account').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name', { exact: true }).fill('New author');
  await dialog.getByLabel('Email', { exact: true }).fill('one@example.org');
  const limit = 'This connection has reached its limit of new accounts. Log in to an account you have, or try again ';
  for (const [status, body, text] of [
    [
      403,
      { error: 'connection_restricted', connectionType: 'vpn' },
      'New accounts cannot be created over a VPN, proxy, iCloud Private Relay or datacenter connection. Turn it off and try again; after that you can log in from any connection.',
    ],
    [503, { error: 'connection_check_unavailable' }, 'The service cannot check your connection right now. Try again in a few minutes.'],
    // A midnight in UTC, which is 1 in the morning in Rome.
    [429, { error: 'address_limit', retryAt: Date.UTC(2027, 0, 15) / 1000 }, limit + 'after Jan 15, 2027.'],
    [429, { error: 'address_limit' }, limit + 'later.'],
    // One second more than a date can hold. The check of the connection comes first, so that this text is a new one.
    [503, { error: 'connection_check_unavailable' }, 'The service cannot check your connection right now. Try again in a few minutes.'],
    [429, { error: 'address_limit', retryAt: 8_640_000_000_001 }, limit + 'later.'],
  ]) {
    refusal = [status, body];
    await dialog.getByLabel('New password').fill('this is a test password');
    await button(dialog, 'Create account').click();
    await dialog.getByText(text, { exact: true }).waitFor();
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { openSite } from './browser.mjs';
import { identity, newAccountKey } from '../src/lib/accounts/identity.ts';

const button = (page, name) => page.getByRole('button', { name, exact: true });

// Email sign-up stays off in a build that names no service.
process.env.VITE_FORGE_RPC_URL = 'wss://rpc.bitsocialforge.com';

test('account tools stay bound to the login, service and tab that opened them', async (t) => {
  const { browser, origin } = await openSite(t);
  const context = await browser.newContext();
  context.setDefaultTimeout(5000);
  let challenges = 0;
  let registrations = 0;
  let unavailable = false;
  const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, authorization' };
  await context.route('**/.well-known/bitsocial-account', (route) => {
    if (unavailable) return route.abort();
    const host = new URL(route.request().url()).hostname;
    const json = { v: 1, api: 'https://accounts.example/api' };
    if (host === 'choice.example') json.antispam = { type: 'turnstile', sitekey: 'test-key' };
    return route.fulfill({ json, headers });
  });
  await context.route('https://accounts.example/api/**', (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (request.url().endsWith('/challenge')) return route.fulfill({ json: { challenge: 'synthetic', expiresAt: Date.now() + 30000 }, headers });
    if (request.url().endsWith('/signup')) registrations++;
    return route.fulfill({ json: { token: 'a-test-token-no-real-account' }, headers });
  });
  await context.route('https://challenges.cloudflare.com/**', (route) => {
    challenges++;
    return route.fulfill({
      contentType: 'application/javascript',
      body: `window.turnstile = {
        render(container, options) {
          container.textContent = 'Interactive test challenge';
          options['before-interactive-callback']();
          return 'test';
        },
        remove() {}
      };`,
    });
  });

  async function open() {
    const page = await context.newPage();
    await page.goto(origin);
    await page.locator('.account-button:enabled').waitFor();
    return page;
  }
  async function restore(page, key) {
    await button(page, 'Log in').click();
    await button(page, 'Use a recovery key').click();
    await page.getByLabel('Recovery key', { exact: true }).fill(key);
    await button(page, 'Open my account').click();
    await button(page, 'Sign out').waitFor();
  }
  async function signOut(page) {
    await button(page, 'Sign out').click();
    await button(page, 'Sign out on this device').click();
    await page.getByRole('dialog').waitFor({ state: 'detached' });
  }

  await t.test('a service chosen on login is kept for signup, which can be cancelled during a challenge', async () => {
    const page = await open();
    try {
      const dialog = page.getByRole('dialog');
      await button(page, 'Log in').click();
      await dialog.getByText('Change service').click();
      await dialog.getByLabel('Service host').fill('choice.example');
      await button(dialog, 'Connect to service').click();
      await dialog.getByLabel('Email', { exact: true }).waitFor();
      await button(dialog, 'Create an account').click();
      await dialog.getByLabel('Email', { exact: true }).fill('signup@example.org');
      assert.equal(await dialog.locator('.account-service bdi').innerText(), 'choice.example');
      assert.equal(challenges, 0);
      await dialog.getByLabel('New password').fill(crypto.randomUUID());
      await button(dialog, 'Create account').click();
      await dialog.getByText('Interactive test challenge').waitFor();
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'detached' });
      assert.equal(challenges, 1);
      assert.equal(registrations, 0);
    } finally {
      await page.close();
    }
  });

  await t.test('a different account cannot inherit an open sign-out confirmation or backup view', async () => {
    const page = await open();
    const first = newAccountKey();
    const second = newAccountKey();
    await restore(page, first);
    const peer = await open();
    await button(peer, 'Your account').click();
    await button(peer, 'Sign out').click();
    const confirmation = button(peer, 'Sign out on this device');
    await confirmation.waitFor();
    await signOut(page);
    await restore(page, second);
    await peer.locator('.account-button bdi').waitFor();
    assert.equal(await confirmation.count(), 0);
    await peer
      .getByRole('alert')
      .filter({ hasText: /another tab/ })
      .waitFor();
    await button(peer, 'Close').click();
    await button(peer, 'Your account').click();
    assert.equal(await peer.locator('.profile-owner code').textContent(), (await identity(second)).address);
    await button(peer, 'Show recovery key').click();
    await peer.getByLabel('Recovery key', { exact: true }).waitFor();
    await signOut(page);
    await restore(page, second);
    await peer.locator('.account-button bdi').waitFor();
    assert.equal(await peer.getByLabel('Recovery key', { exact: true }).count(), 0);
    await signOut(page);
    await peer.close();
    await page.close();
  });

  await t.test('the explicit offline option keeps one identity through backup, restore and later registration', async () => {
    const page = await open();
    const dialog = page.getByRole('dialog');
    try {
      unavailable = true;
      await button(page, 'Create account').click();
      await dialog.getByLabel('Name', { exact: true }).fill('Library reader');
      await button(dialog, 'Create account').click();
      await button(dialog, 'Show recovery key').waitFor();
      const address = await dialog.locator('.profile-owner code').innerText();
      assert.match(address, /^12D3/);
      assert.equal(await dialog.locator('.profile-owner h3').innerText(), 'Library reader');
      await button(dialog, 'Show recovery key').click();
      const key = await dialog.getByLabel('Recovery key', { exact: true }).inputValue();
      await button(dialog, 'I saved my recovery key').click();
      await signOut(page);
      await restore(page, key);
      assert.equal(await dialog.locator('.profile-owner code').innerText(), address);
      assert.equal(registrations, 0);

      unavailable = false;
      await button(dialog, 'Sign up by email').click();
      await dialog.getByLabel('Email', { exact: true }).fill('reader@example.org');
      await dialog.getByLabel('New password').fill(crypto.randomUUID());
      await button(dialog, 'Create account').click();
      await button(dialog, 'Change email or password').waitFor();
      assert.equal(await dialog.locator('.profile-owner code').innerText(), address);
      assert.equal(registrations, 1);
      await signOut(page);
    } finally {
      unavailable = false;
      await page.close();
    }
  });
});

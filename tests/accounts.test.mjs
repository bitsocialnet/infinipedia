import assert from 'node:assert/strict';
import test from 'node:test';
import { openSite, withoutWikipedia } from './browser.mjs';
import { readPassage } from '../src/lib/passage.ts';
import { readIssue } from '../src/lib/issue.ts';
import { identity } from '../src/lib/accounts/identity.ts';
import { normalizeBareKey } from '@bitsocial/account-client';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const login = async (page) => {
  await page.getByLabel('Email', { exact: true }).fill('one@example.org');
  await page.getByLabel('Password', { exact: true }).fill('this is a test password');
  await button(page.getByRole('dialog'), 'Log in').click();
};
async function logout(page) {
  await button(page, 'Sign out').click();
  await button(page, 'Sign out on this device').click();
  await page.getByRole('dialog').waitFor({ state: 'detached' });
}
async function sign(page, name) {
  await page.getByRole('link', { name: 'Edit', exact: true }).click();
  await page.locator('#passage-1 .choose-passage').click();
  await page.getByLabel('Your text').fill('Text by ' + name);
  await page.getByLabel('Why change it?').fill('Add detail.');
  await page.getByLabel('Link to a source').fill('https://example.org/source');
  await page.getByLabel('Did AI write any of this?').selectOption('none');
  if (name === 'Guest') await page.getByLabel('Your name').fill(name);
  else assert.equal(await page.getByLabel('Your name').inputValue(), name);
  await button(page, 'Save and get a link').click();
  await page.locator('.version-page').waitFor();
  return (await readPassage(page.url().split('/v/')[1])).edits.at(-1);
}
async function publish(page, name) {
  await page.locator('.topbar').getByRole('link', { name: 'Saved', exact: true }).click();
  await page.getByRole('link', { name: 'Publish your edits as a collection' }).click();
  await page.getByLabel('Name', { exact: true }).fill(name);
  await page.getByLabel('What is your point of view?').fill('Keep the history of the article.');
  await button(page, 'Publish and get a link').click();
  await page.waitForURL('**/#/edition/**');
  return (await readIssue(page.url().split('/edition/')[1])).index;
}

// Named here so a different VITE_FORGE_RPC_URL in the shell cannot change the build under test.
process.env.VITE_FORGE_RPC_URL = 'wss://rpc.bitsocialforge.com';

test('an account signs passages and editions, receives email verification and restores its key without replacing the guest', async (t) => {
  const { origin, browser } = await openSite(t);
  const context = await browser.newContext();
  await withoutWikipedia(context);
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  const dialog = page.getByRole('dialog');
  const api = 'https://accounts.example/api';
  const token = 'dummy-account-token-for-tests';
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  const requests = [];
  let registration;
  let verified = false;
  let offline = false;
  let revocations = 0;
  let workerCsp;
  context.on('response', (res) => {
    if (res.url().includes('account.worker-')) workerCsp = res.headers()['content-security-policy'];
  });
  await context.route('**/.well-known/bitsocial-account', (route) =>
    offline ? route.abort() : route.fulfill({ json: { v: 1, api, settings: 'https://accounts.example/?account=app' }, headers: { 'Access-Control-Allow-Origin': '*' } }),
  );
  await context.route(api + '/**', (route) => {
    const req = route.request();
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, authorization' };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const body = req.postDataJSON();
    requests.push({ url: req.url(), body });
    const reply = (json, status = 200) => route.fulfill({ json, status, headers });
    switch (req.url().split('/').at(-1)) {
      case 'challenge':
        return reply({ challenge: 'signed-request', expiresAt: Date.now() + 30000 });
      case 'signup':
        registration = body;
        return reply({ verification: 'email' }, 202);
      case 'verify':
        if (body.code !== '12345678') return reply({ error: 'invalid_code' }, 401);
        verified = body.authSecret === registration.authSecret && body.expectedPublicKey === registration.keyProof.publicKey;
        return reply({ token });
      case 'login':
        if (!body.mfaCode) return reply({ error: 'mfa_required' }, 401);
        return reply({ token, encryptedKey: registration.encryptedKey });
      case 'logout':
        if (req.headers().authorization === 'Bearer ' + token) revocations++;
        return reply({});
      default:
        return route.abort();
    }
  });
  const wiki = origin + '#/wiki/Pluto';
  await page.goto(wiki);
  const guest = await sign(page, 'Guest');
  await publish(page, 'Guest issue');
  await page.goto(wiki);
  assert.equal(requests.length, 0);
  await button(page, 'Create account').click();
  await dialog.getByLabel('Name', { exact: true }).fill('New author');
  await dialog.getByLabel('Email', { exact: true }).fill('typo@example.org');
  await dialog.getByLabel('New password').fill('this is a test password');
  await button(dialog, 'Create account').click();
  await dialog.getByText(/does not exist until/).waitFor();
  const pendingKey = registration.keyProof.publicKey;
  await page.reload();
  await button(page, 'Your account').click();
  await dialog.getByText(/typo@example.org/).waitFor();
  assert.equal(await button(dialog, 'Change email or password').count(), 1);
  await button(dialog, 'Change email or password').click();
  assert.equal(await dialog.getByText('Change service').count(), 0);
  const email = dialog.getByLabel('Email', { exact: true });
  assert.equal(await email.inputValue(), 'typo@example.org');
  await email.fill('one@example.org');
  await dialog.getByLabel('New password').fill('this is a test password');
  await button(dialog, 'Create account').click();
  await dialog.getByText(/one@example.org/).waitFor();
  assert.equal(registration.keyProof.publicKey, pendingKey);
  assert.equal(registration.email, 'one@example.org');
  await dialog.getByLabel('Password', { exact: true }).fill('this is a test password');
  await dialog.getByLabel('Verification code').fill('00000000');
  await button(dialog, 'Verify email').click();
  await dialog.getByRole('alert').waitFor();
  await dialog.getByLabel('Verification code').fill('12345678');
  await button(dialog, 'Verify email').click();
  await button(dialog, 'Show recovery key').click();
  assert.equal(verified, true);
  const backup = await dialog.getByLabel('Recovery key', { exact: true }).inputValue();
  const signer = await identity(normalizeBareKey(backup));
  assert.equal(backup.length, 43);
  assert.match(workerCsp, /wasm-unsafe-eval/);
  await button(dialog, 'Hide key').click();
  await dialog.getByText(/Save your recovery key now/).waitFor();
  assert.equal(await dialog.getByRole('link', { name: /accounts.example/ }).getAttribute('href'), 'https://accounts.example/?account=app');
  await button(dialog, 'Show recovery key').click();
  await button(dialog, 'I saved my recovery key').click();
  await button(dialog, 'Show recovery key').waitFor();
  assert.equal(await dialog.getByText(/Save your recovery key now/).count(), 0);
  assert.equal(await dialog.locator('code').textContent(), signer.address);
  await button(dialog, 'Close').click();
  const edit = await sign(page, 'New author');
  assert.equal(edit.publicKey, signer.publicKey);
  assert.notEqual(edit.publicKey, guest.publicKey);
  await page.locator('.version-page summary').filter({ hasText: 'Technical details' }).first().click();
  assert.equal(await page.locator('.signing-address').innerText(), signer.address);
  const issue = await publish(page, 'Account issue');
  assert.equal(issue.publicKey, signer.publicKey);
  await page.locator('.issue-identity summary').click();
  assert.equal(await page.locator('.issue-identity .signing-address').innerText(), signer.address);
  assert(!page.url().includes(backup));
  await page.reload();
  await button(page, 'Your account').click();
  await logout(page);
  assert.equal(revocations, 1);
  await page.goto(origin + '#/publish');
  assert.equal(await page.getByLabel('Name', { exact: true }).inputValue(), 'Guest issue');
  await page.goto(wiki);
  await button(page, 'Log in').click();
  await login(page);
  await dialog.getByLabel('Authenticator code').fill('123456');
  await button(dialog, 'Log in').click();
  await dialog.getByText(signer.address).waitFor();
  await button(dialog, 'Close').click();
  await page.goto(origin + '#/publish');
  assert.equal(await page.getByLabel('Name', { exact: true }).inputValue(), 'Account issue');

  const inProgress = await context.newPage();
  inProgress.setDefaultTimeout(5000);
  await inProgress.goto(origin + '#/publish');
  const name = inProgress.getByLabel('Name', { exact: true });
  await name.fill('Unfinished second issue');
  await page.goto(wiki);
  await page.getByRole('link', { name: 'Edit', exact: true }).click();
  await page.locator('#passage-1 .choose-passage').click();
  await page.getByLabel('Your text').fill('An unfinished edit');
  const peer = await context.newPage();
  await peer.goto(wiki);
  await button(peer, 'Your account').click();
  await logout(peer);
  await page.getByText(/Your account changed/).waitFor();
  await button(inProgress, 'Log in').waitFor();
  assert.equal(await name.inputValue(), 'Unfinished second issue');
  assert(await button(inProgress, 'Publish and get a link').isDisabled());
  assert(await button(page, 'Save and get a link').isDisabled());
  assert.equal(await page.getByLabel('Your text').inputValue(), 'An unfinished edit');
  await page.keyboard.press('Escape');
  await peer.close();
  offline = true;
  await button(page, 'Log in').click();
  await dialog.getByText(/service is unavailable/).waitFor();
  await button(dialog, 'Use a recovery key').click();
  await dialog.getByLabel('Recovery key', { exact: true }).fill(backup);
  await button(dialog, 'Open my account').click();
  await dialog.getByText(signer.address).waitFor();
  await button(inProgress, 'Your account').waitFor();
  assert.equal(await name.inputValue(), 'Unfinished second issue');
  assert(await button(inProgress, 'Publish and get a link').isEnabled());
  await inProgress.close();
  await button(dialog, 'Close').click();
  await page.goto(origin + '#/publish');
  assert.equal(await page.getByLabel('Name', { exact: true }).inputValue(), 'Account issue');
  const sent = JSON.stringify(requests) + (await page.evaluate(() => JSON.stringify(localStorage)));
  for (const secret of [backup, 'this is a test password', token]) assert(!sent.includes(secret));
  assert.deepEqual(errors, []);
});

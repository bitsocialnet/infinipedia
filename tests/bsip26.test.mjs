import assert from 'node:assert/strict';
import test from 'node:test';
import vectors from './bsip26-vectors.json' with { type: 'json' };
import {
  decryptAccountKey,
  deriveAccountSecrets,
  discoverAccountService,
  normalizeBareKey,
  normalizeEmail,
  normalizePassword,
  logOutOnForge,
} from '../src/lib/accounts/bsip26.ts';
import { forge, identity } from '../src/lib/accounts/identity.ts';

const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });
const token = 'an-opaque-token-for-tests';
const first = vectors.cases[0];
const service = { host: 'accounts.example', api: first.keyProof.service };
const login = { service, email: first.emailInput, password: first.passwordInput };

test('BSIP-26 normalizes credentials as Forum and Seedit do', () => {
  for (const entry of vectors.emailNormalization) {
    if (entry.valid === false) assert.throws(() => normalizeEmail(entry.input), /invalid_email/);
    else assert.equal(normalizeEmail(entry.input), entry.email);
  }
  for (const entry of vectors.passwordNormalization) {
    if (entry.valid === false) assert.throws(() => normalizePassword(entry.input), /invalid_password/);
    else assert.equal(Buffer.from(normalizePassword(entry.input)).toString('hex'), entry.nfcHex);
  }
  assert.throws(() => normalizeBareKey(first.accountPrivateKey.slice(0, 42) + 'F'), /invalid_key/);
});

for (const v of vectors.cases)
  test('BSIP-26 official vector, including the profile address and proof, ' + v.name, async (t) => {
    const { authSecret, wrapKey } = await deriveAccountSecrets(v.emailInput, v.passwordInput);
    assert.equal(authSecret, v.authSecret);
    assert.equal(wrapKey.extractable, false);
    const seed = await decryptAccountKey(wrapKey, v.encryptedKey);
    assert.equal(seed, v.accountPrivateKey + '=');
    const signer = await identity(seed);
    assert.equal(signer.address, v.accountAddress);
    assert.equal(Buffer.from(signer.publicKey, 'base64url').toString('base64').replace(/=+$/, ''), v.accountPublicKey);
    let request;
    t.mock.method(globalThis, 'fetch', async (url, opts) => {
      assert.equal(opts.credentials, 'omit');
      assert.equal(opts.redirect, 'error');
      if (url.endsWith('/challenge')) return reply({ challenge: v.keyProof.challenge, expiresAt: 1 });
      if (url.endsWith('/login')) return reply({ token, encryptedKey: v.encryptedKey });
      request = JSON.parse(opts.body);
      return reply({ token });
    });
    const details = { service: { ...service, api: v.keyProof.service }, email: v.emailInput, password: v.passwordInput };
    assert.deepEqual(await forge.signUpOnForge({ ...details, accountPrivateKey: seed }), { authKey: token });
    assert.deepEqual(request, {
      email: v.email,
      authSecret,
      label: 'infinipedia',
      encryptedKey: request.encryptedKey,
      keyProof: { publicKey: v.keyProof.publicKey, challenge: v.keyProof.challenge, signature: v.keyProof.signature },
    });
    assert.notEqual(request.encryptedKey.iv, v.encryptedKey.iv);
    assert.equal(await decryptAccountKey(wrapKey, request.encryptedKey), seed);
    assert(!JSON.stringify(request).includes(v.accountPrivateKey));
    assert.deepEqual(await forge.logInOnForge(details), { authKey: token, privateKey: seed });
  });

test('discovery accepts a host or a loopback dev service and rejects unsafe service URLs before login', async (t) => {
  let api = service.api;
  const fetch = t.mock.method(globalThis, 'fetch', async () => reply({ v: 1, api }));
  for (const invalid of ['http://example.com', 'https://a@b.test', 'https://a.test?q', 'example.com#fragment', 'https://example.com/api', 'example.com\\@another.com']) {
    await assert.rejects(discoverAccountService(invalid), /invalid_service/);
  }
  assert.equal(fetch.mock.callCount(), 0);
  assert.deepEqual(await discoverAccountService('accounts.example'), service);
  assert.equal(fetch.mock.calls[0].arguments[0], 'https://accounts.example/.well-known/bitsocial-account');
  for (const invalid of ['http://accounts.example/api', 'http://localhost:9876/api', 'https://accounts.example/api/', 'https://accounts.example/?key']) {
    api = invalid;
    await assert.rejects(discoverAccountService('accounts.example'), /invalid_service/);
  }
  api = 'http://localhost:9876/api';
  assert.equal((await discoverAccountService('ws://localhost:9876')).api, api);
});

test('email verification is bound to the local key and a failed unlock revokes only the new token', async (t) => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    requests.push([url, opts]);
    if (url.endsWith('/challenge')) return reply({ challenge: 'test', expiresAt: 5 });
    if (url.endsWith('/signup')) return reply({ verification: 'email' }, 202);
    if (url.endsWith('/login')) return reply({ token, encryptedKey: {} });
    return reply({ token });
  });
  const details = { ...login, accountPrivateKey: first.accountPrivateKey };
  await assert.rejects(forge.signUpOnForge(details), /email_unverified/);
  await forge.verifyForgeAccount({ ...details, code: 'ABCDEFGH' });
  const verification = JSON.parse(requests.at(-1)[1].body);
  assert.equal(verification.expectedPublicKey, first.accountPublicKey);
  assert(!JSON.stringify(verification).includes(first.accountPrivateKey));
  await assert.rejects(forge.logInOnForge(login), /unlock_failed/);
  assert.equal(requests.at(-1)[0], service.api + '/logout');
  assert.deepEqual(requests.at(-1)[1].headers, { authorization: 'Bearer ' + token });
  assert.equal(requests.at(-1)[1].body, undefined);
  await assert.rejects(logOutOnForge(service, 'bad/credentials'), /invalid_request/);
});

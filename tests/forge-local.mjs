// Explicit opt-in only. Creates a synthetic user on an isolated loopback Forge
// local-alpha instance. No credential, seed or profile is printed.
import assert from 'node:assert/strict';
import test from 'node:test';
import { discoverAccountService, logOutOnForge } from '../src/lib/accounts/bsip26.ts';
import { forge, identity, newAccountKey } from '../src/lib/accounts/identity.ts';
import { runProfile } from '../src/lib/accounts/profile.ts';

test('local Forge provisions a profile and a later device finds it without re-creating it', async () => {
  const service = await discoverAccountService('127.0.0.1:9876');
  assert.equal(new URL(service.api).origin, 'http://127.0.0.1:9876');
  assert.equal(service.node, 'ws://127.0.0.1:9876');
  const login = { service, email: crypto.randomUUID() + '@example.com', password: crypto.randomUUID() };
  const seed = newAccountKey();
  const signup = await forge.signUpOnForge({ ...login, accountPrivateKey: seed });
  const first = { node: service.node, authKey: signup.authKey };
  try {
    assert.equal(await runProfile(first, seed, 'lookup'), undefined);
    const hosted = await runProfile(first, seed, 'create', 'Draft editor');
    assert.equal(hosted.title, 'Draft editor');
    assert.equal(hosted.started, true);
  } finally {
    await logOutOnForge(service, first.authKey);
  }
  const restored = await forge.logInOnForge(login);
  try {
    const second = { node: service.node, authKey: restored.authKey };
    assert.equal((await identity(restored.privateKey)).address, (await identity(seed)).address);
    const found = await runProfile(second, restored.privateKey, 'lookup');
    assert.equal(found.title, 'Draft editor');
    assert.equal(found.started, true);
    assert.deepEqual(await runProfile(second, restored.privateKey, 'create'), found);
  } finally {
    await logOutOnForge(service, restored.authKey);
  }
});

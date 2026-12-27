import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { connectReporter, pageKind } from '../src/lib/report-client.ts';

test('report diagnostics exclude article titles, draft text and shared edition tokens', () => {
  assert.equal(pageKind('#/wiki/Personal%20notes?passage=private'), 'Article');
  assert.equal(pageKind('#/wiki/Private/fork/parent/secret'), 'Article');
  assert.equal(pageKind('#/edition/private-link'), 'Edition');
  assert.equal(pageKind('#/v/secret'), 'Version');
  assert.equal(pageKind('#/discover/my-search'), 'Discover');
  assert.equal(pageKind('#/unrecognized/private'), 'Home');
});

test('the publisher uses a disposable, storage-free client and never starts a cancelled one', async (t) => {
  const mock =
    'data:text/javascript,' +
    encodeURIComponent(`
    export const clients = [];
    export default async options => {
      const client = { options, on() {}, destroy() { this.closed = true; } };
      clients.push(client);
      return client;
    };
  `);
  const hooks = registerHooks({
    resolve(name, context, next) {
      return name === '@pkcprotocol/pkc-js' ? { url: mock, shortCircuit: true } : next(name, context);
    },
  });
  t.after(() => hooks.deregister());
  const { clients } = await import(mock);
  await assert.rejects(connectReporter(AbortSignal.abort()), { name: 'AbortError' });
  assert.equal(clients.length, 0);
  const { pkc, release } = await connectReporter(new AbortController().signal);
  assert.equal(pkc, clients[0]);
  assert.equal(pkc.options.noData, true);
  await release();
  assert.equal(pkc.closed, true);
});

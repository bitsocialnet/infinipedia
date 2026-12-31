import test from 'node:test';
import assert from 'node:assert/strict';
import { nodeOrigin, runProfile } from '../src/lib/accounts/profile.ts';
import vectors from './bsip26-vectors.json' with { type: 'json' };

const { accountAddress: address, accountPrivateKey: seed } = vectors.cases[0];
const minter = vectors.cases[1].accountAddress;
const node = 'wss://host.example';
const authKey = 'isolated-credential';
const localCommunity = { address, anchor: { publicKey: address }, signer: { address: minter }, started: true, anchorRecordSequence: 0 };
const community = { roles: { [address]: { role: 'owner' } }, suggested: { uiType: 'author' }, title: 'One profile' };

function setup(t, response, refusal) {
  const requests = [];
  let closed = false;
  const saved = globalThis.WebSocket;
  t.after(() => {
    globalThis.WebSocket = saved;
  });
  globalThis.WebSocket = class {
    static OPEN = 1;
    readyState = 1;
    constructor(url) {
      assert.equal(url, node + '/' + authKey);
      queueMicrotask(() => this.onopen());
    }
    send(raw) {
      assert(!raw.includes(seed));
      assert(!raw.includes(authKey));
      const { method, id, params } = JSON.parse(raw);
      requests.push({ method, params });
      const send = (payload) => this.onmessage({ data: JSON.stringify({ jsonrpc: '2.0', ...payload }) });
      const notify = (event, result, subscription = id) => send({ params: { subscription, event, result } });
      // A stale notification and the real snapshot can both precede the response.
      if (method === 'communitiesSubscribe') {
        notify('communitieschange', { communities: [] }, 100);
        notify('communitieschange', { communities: refusal ? [] : [{ publicKey: address, started: true }] });
      } else if (method === 'communityUpdateSubscribe') {
        notify('update', { localCommunity, community: { ...community, title: 'wrong subscription' } }, 100);
        notify('update', response);
      } else if (method === 'prepareAnchorPublish') {
        send({ id, error: { data: { nodeError: 'ERR_UNABLE_TO_DETERMINE_ANCHOR_SEQUENCE' } } });
        return;
      } else if (method === 'createCommunity' && refusal) {
        send({ id, error: { code: -32004, message: 'Conflict', data: refusal } });
        return;
      } else throw new Error('unexpected write');
      send({ id, result: { subscriptionId: id } });
    }
    close() {
      closed = true;
    }
  };
  return { requests, closed: () => closed };
}

test('only a secure WebSocket origin or a local development node can host a profile', () => {
  for (const value of [
    'ws://host.example',
    'https://host.example',
    'wss://host.example/key',
    'wss://user@host.example',
    'wss://host.example?key',
    'ws://127.0.0.1.example',
  ])
    assert.throws(() => nodeOrigin(value));
  assert.equal(nodeOrigin('ws://127.0.0.1:9876/'), 'ws://127.0.0.1:9876');
});

test('hosted lookup accepts early snapshots only from the right subscription, then detaches', async (t) => {
  const observed = setup(t, { localCommunity, community });
  assert.deepEqual(await runProfile({ node, authKey }, seed, 'lookup'), { node, started: true, title: 'One profile' });
  assert.deepEqual(observed.requests, [
    { method: 'communitiesSubscribe', params: [] },
    { method: 'communityUpdateSubscribe', params: [{ publicKey: address }] },
  ]);
  assert(observed.closed());
});

for (const [label, payload] of [
  ['wrong anchor', { community, localCommunity: { ...localCommunity, anchor: { publicKey: minter } } }],
  ['second owner', { localCommunity, community: { ...community, roles: { ...community.roles, [minter]: { role: 'owner' } } } }],
  ['non-profile', { localCommunity, community: { ...community, suggested: { uiType: 'forum' } } }],
])
  test('reject a host returning a ' + label + ' before any write', async (t) => {
    const observed = setup(t, payload);
    await assert.rejects(runProfile({ node, authKey }, seed, 'create'), /profile_unavailable/);
    assert.equal(observed.requests.length, 2);
    assert(observed.closed());
  });

test('never assume sequence zero when moving a profile without an agreed sequence', async (t) => {
  const observed = setup(t, { localCommunity, community });
  await assert.rejects(runProfile({ node, authKey }, seed, 'rotate'), /profile_unavailable/);
  assert.deepEqual(
    observed.requests.map((r) => r.method),
    ['communitiesSubscribe', 'communityUpdateSubscribe', 'prepareAnchorPublish'],
  );
  assert(observed.closed());
});

test('a host that gave out its free profiles for the day says when to try again', async (t) => {
  const retryAt = Date.UTC(2027, 0, 15, 5) / 1000;
  const observed = setup(t, undefined, { reason: 'private', limit: 'newFreeCommunitiesPerDay', retryAt });
  await assert.rejects(runProfile({ node, authKey }, seed, 'create'), { message: 'profile_daily_limit', retryAt });
  assert(observed.closed());
  for (const other of [
    { reason: 'private', limit: 'maxHostedCommunities' },
    { reason: 'private', limit: 'newFreeCommunitiesPerDay', retryAt: 8_640_000_000_001 },
  ]) {
    setup(t, undefined, other);
    await assert.rejects(runProfile({ node, authKey }, seed, 'create'), /profile_unavailable/);
  }
});

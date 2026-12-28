// A disposable Bitsocial node for group checks: one Kubo daemon and one community in temporary folders on loopback ports.
// It needs the `ipfs` command and a pkc-js whose SQLite addon is compiled, which this repository deliberately leaves out.
// Point PKC_JS at another checkout's node_modules/@pkcprotocol/pkc-js. Never part of the regular suite.
import { execFileSync, spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const freePort = () =>
  new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

export async function startGroupNode() {
  if (!process.env.PKC_JS) throw new Error('Set PKC_JS to a pkc-js folder that can host a community.');
  const { default: PKC } = await import(pathToFileURL(join(process.env.PKC_JS, 'dist/bundled/index-with-compile-cache.js')).href);
  const dir = await mkdtemp(join(tmpdir(), 'infinipedia-group-'));
  const env = { ...process.env, IPFS_PATH: join(dir, 'ipfs'), IPFS_TELEMETRY: 'off' };
  execFileSync('ipfs', ['init', '--profile=test'], { env, stdio: 'ignore' });
  const [api, gateway, swarm] = await Promise.all([freePort(), freePort(), freePort()]);
  const file = join(dir, 'ipfs/config');
  const config = JSON.parse(await readFile(file, 'utf8'));
  config.Addresses = { ...config.Addresses, API: '/ip4/127.0.0.1/tcp/' + api, Gateway: '/ip4/127.0.0.1/tcp/' + gateway, Swarm: ['/ip4/127.0.0.1/tcp/' + swarm] };
  config.API = { HTTPHeaders: { 'Access-Control-Allow-Origin': ['*'], 'Access-Control-Allow-Methods': ['GET', 'POST', 'PUT'] } };
  config.Gateway.HTTPHeaders = { 'Access-Control-Allow-Origin': ['*'] };
  // Serve plain paths. A browser on loopback cannot follow the usual subdomain redirect.
  config.Gateway.PublicGateways = { '127.0.0.1': { Paths: ['/ipfs', '/ipns'], UseSubdomains: false } };
  config.AutoConf = { ...config.AutoConf, Enabled: false };
  config.Bootstrap = [];
  config.DNS = { Resolvers: {} };
  config.Routing = { Type: 'none' };
  config.Ipns = { ...config.Ipns, DelegatedPublishers: [] };
  await writeFile(file, JSON.stringify(config));
  const daemon = spawn('ipfs', ['daemon', '--enable-pubsub-experiment', '--enable-namesys-pubsub'], { env });
  let log = '';
  await new Promise((resolve, reject) => {
    const read = (chunk) => {
      log += chunk;
      if (log.includes('Daemon is ready')) resolve();
    };
    daemon.stdout.on('data', read);
    daemon.stderr.on('data', read);
    daemon.once('exit', () => reject(new Error('ipfs stopped: ' + log)));
  });
  const kubo = `http://127.0.0.1:${api}/api/v0`;
  const network = { gateways: [`http://127.0.0.1:${gateway}`], pubsub: [kubo] };
  process.once('exit', () => daemon.kill());
  const pkc = await PKC({ kuboRpcClientsOptions: [kubo], httpRoutersOptions: [], nameResolvers: [], publishInterval: 1000, dataPath: join(dir, 'pkc') });
  const errors = [];
  pkc.on('error', (error) => errors.push(error.message));
  return {
    PKC,
    pkc,
    network,
    errors,
    async stop() {
      await pkc.destroy();
      daemon.removeAllListeners('exit');
      daemon.kill('SIGTERM');
      await new Promise((done) => daemon.once('close', done));
      await rm(dir, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}

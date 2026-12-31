import { discoverAccountService, getForgeAccountErrorCode, logOutOnForge, normalizeBareKey, normalizeEmail, type AccountService } from '@bitsocial/account-client';
import { forge, identity, newAccountKey } from './identity.ts';
import { nodeOrigin, runProfile } from './profile.ts';
import { activeAccount, saveAccount, unlock, type PrivateAccount } from './vault.ts';
import { isTimestamp, type Job, type Reply } from './messages.ts';

async function create(seed: string, name = ''): Promise<PrivateAccount> {
  const { publicKey, address } = await identity(seed);
  return { seed, account: { publicKey, address, revision: '', name: name.trim(), backedUp: false } };
}

const retryTime = (error: unknown) => (error instanceof Error && 'retryAt' in error && isTimestamp(error.retryAt) ? { retryAt: error.retryAt } : {});

async function revoke(service: AccountService, token: string) {
  return logOutOnForge(service, token).then(
    () => true,
    () => false,
  );
}

async function perform({ request, expected }: Job): Promise<Reply> {
  const current = await activeAccount();
  if (current?.revision !== expected) return { error: 'account_changed' };
  const saved = expected ? await unlock(expected) : undefined;
  const account = saved?.account;
  const persist = async (value?: PrivateAccount): Promise<Reply> => {
    const account = await saveAccount(expected, value);
    // No messages contain credentials. Peers re-read the committed state.
    try {
      const channel = new BroadcastChannel('infinipedia-account');
      channel.postMessage('changed');
      channel.close();
    } catch {
      // The storage transaction already committed. A tab also refreshes on focus.
    }
    return { account };
  };
  if (request.type === 'export' && saved) {
    return { account: saved.account, backup: saved.seed.replace(/=+$/, '') };
  }
  if (request.type === 'backup-saved' && saved) {
    return persist({ ...saved, account: { ...saved.account, backedUp: true } });
  }
  if (request.type === 'create-local' && !saved) {
    return persist(await create(newAccountKey(), request.name));
  }
  if (request.type === 'import' && !saved) {
    const imported = await create(normalizeBareKey(request.key));
    imported.account.backedUp = true;
    return persist(imported);
  }
  if (request.type === 'logout' && saved) {
    await persist();
    if (saved.account.login && saved.token && !(await revoke(saved.account.login.service, saved.token))) return { error: 'logout_offline' };
    return {};
  }
  if (request.type === 'profile' && saved) {
    const { login } = saved.account;
    const own = request.own === null ? undefined : (request.own ?? saved.own);
    if (own) {
      try {
        own.node = nodeOrigin(own.node);
      } catch {
        return { error: 'invalid_node' };
      }
      if (!/^[\w-]{1,512}$/.test(own.authKey)) return { error: 'invalid_node' };
    }
    const host = own ?? (login?.service.node && saved.token ? { node: login.service.node, authKey: saved.token } : undefined);
    if (!host) return { error: 'invalid_node' };
    let profile;
    try {
      profile = await runProfile(host, saved.seed, request.action, saved.account.name, !!own);
    } catch (error) {
      const limited = error instanceof Error && error.message === 'profile_daily_limit';
      return { error: limited ? 'profile_daily_limit' : 'profile_unavailable', ...retryTime(error) };
    }
    return persist({ ...saved, own, account: { ...saved.account, ownNode: own?.node, profile, name: profile?.title ?? saved.account.name } });
  }

  async function bind(service: AccountService, email: string, record: PrivateAccount, token: string, registration = false): Promise<Reply> {
    try {
      return await persist({ ...record, token, account: { ...record.account, login: { service, email }, pending: undefined } });
    } catch (error) {
      await revoke(service, token);
      if (registration) return { error: 'registered_not_saved' };
      throw error;
    }
  }
  if (request.type === 'verify' && saved && account?.pending) {
    const { service, email } = account.pending;
    const { authKey } = await forge.verifyForgeAccount({ service, email, accountPrivateKey: saved.seed, password: request.password, code: request.code.trim() });
    return bind(service, email, saved, authKey, true);
  }
  if (request.type === 'login' || request.type === 'signup' || request.type === 'credentials') {
    const { service, password, mfaCode } = request;
    const email = normalizeEmail(request.email);
    const details = { service, email, password, mfaCode };
    if (request.type === 'login') {
      if (account?.login) return { error: 'account_changed' };
      const result = await forge.logInOnForge(details);
      if (saved && saved.seed !== result.privateKey) {
        await revoke(service, result.authKey);
        return { error: 'key_mismatch' };
      }
      return bind(service, email, saved ?? (await create(result.privateKey)), result.authKey);
    }
    const pending = account?.pending;
    // A corrected email restarts verification on the same service with the same signer.
    if (pending && (pending.service.api !== service.api || pending.service.host !== service.host || pending.kind !== request.type)) return { error: 'account_changed' };
    if (request.type === 'credentials' && (!saved || (account?.login && account.login.service.api !== service.api))) return { error: 'account_changed' };
    if (request.type === 'signup' && account?.login) return { error: 'account_changed' };
    const record = saved ?? (await create(newAccountKey(), request.name));
    const input = { ...details, accountPrivateKey: record.seed };
    try {
      const { authKey } =
        request.type === 'signup' ? await forge.signUpOnForge({ ...input, turnstileToken: request.turnstileToken }) : await forge.changeForgeCredentials(input);
      return bind(service, email, record, authKey, true);
    } catch (error) {
      if (getForgeAccountErrorCode(error) !== 'email_unverified') throw error;
      return persist({ ...record, account: { ...record.account, pending: { kind: request.type, service, email } } });
    }
  }
  return { error: 'account_changed' };
}

async function run(job: Job): Promise<Reply> {
  try {
    if (job.request.type === 'discover') return { service: await discoverAccountService(job.request.host) };
    // Serialize remote credential changes as well as local writes, including across tabs.
    return await navigator.locks.request('infinipedia-account', { ifAvailable: true }, (lock) =>
      lock ? perform(job) : Promise.resolve<Reply>({ error: 'account_busy' }),
    );
  } catch (error) {
    if (error instanceof Error && error.message === 'account_changed') return { error: 'account_changed' };
    if (error instanceof DOMException || (error instanceof Error && error.message === 'storage_failed')) return { error: 'storage_failed' };
    return { error: getForgeAccountErrorCode(error), ...retryTime(error) };
  }
}
self.onmessage = async ({ data }: MessageEvent<Job>) => self.postMessage(await run(data));

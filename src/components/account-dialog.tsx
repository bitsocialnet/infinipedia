import i18next from 'i18next';
import { useTranslation } from 'react-i18next';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { accountRequest, defaultHost, useAccount } from '../lib/accounts/client';
import type { AccountService } from '@bitsocial/account-client';
import { accountError } from '../lib/accounts/errors';
import type { Failure, Request } from '../lib/accounts/messages';
import type { Account } from '../lib/accounts/vault';
import { getTurnstileToken } from '../lib/accounts/turnstile';
import { ToolDialog } from './tool-dialog';

const titles = {
  signup: () => i18next.t('create_a_bitsocial_account'),
  login: () => i18next.t('log_in_to_bitsocial'),
  manage: () => i18next.t('bitsocial_account'),
  import: () => i18next.t('use_a_backup_key'),
  credentials: () => i18next.t('set_email_and_password'),
  verify: () => i18next.t('verify_your_email'),
  backup: () => i18next.t('your_backup_key'),
  node: () => i18next.t('use_your_own_node'),
  logout: () => i18next.t('sign_out_of_bitsocial'),
};
type View = keyof typeof titles;
type Submit = (request: Request) => Promise<void>;
type Form = FormEvent<HTMLFormElement>;
const field = (form: FormData, name: string) => String(form.get(name) ?? '');

export default function AccountDialog({ initial, close }: { initial: 'login' | 'signup' | 'manage'; close: () => void }) {
  const { t } = useTranslation();
  const { account, unavailable } = useAccount();
  const [revision, setRevision] = useState(account?.revision);
  const [host, setHost] = useState(defaultHost);
  const [screen, setScreen] = useState<View>(account?.pending ? 'verify' : initial);
  const [busy, setBusy] = useState<Request['type']>();
  const [error, setError] = useState<Failure>();
  const [retryAt, setRetryAt] = useState<number>();
  const [backup, setBackup] = useState<{ key: string; owner: string }>();
  const [info, setInfo] = useState('');
  const preparing = useRef<AbortController | null>(null);
  const view =
    !account && !['login', 'signup', 'import'].includes(screen)
      ? 'login'
      : (account?.login && ['login', 'signup', 'import'].includes(screen)) || (screen === 'verify' && !account?.pending)
        ? 'manage'
        : screen;
  const locked = busy !== undefined && busy !== 'profile';
  // A worker refreshes the account before its result arrives. While idle, a
  // different revision means the dialog belongs to an earlier session.
  const stale = !busy && revision !== account?.revision;
  useEffect(() => () => preparing.current?.abort(), []);
  useEffect(() => {
    if (stale) preparing.current?.abort();
  }, [stale]);

  function show(next: View) {
    setError(undefined);
    setInfo('');
    setBackup(undefined);
    setScreen(next);
  }

  const submit: Submit = async (request) => {
    if (busy || preparing.current || stale) return;
    setError(undefined);
    setInfo('');
    if (request.type === 'signup' && request.service.antispam?.type === 'turnstile') {
      const controller = new AbortController();
      preparing.current = controller;
      setInfo(t('checking_your_browser'));
      try {
        request.turnstileToken = await getTurnstileToken(request.service.antispam.sitekey, controller.signal);
        if (controller.signal.aborted) return;
      } catch {
        setError('antispam_failed');
        return;
      } finally {
        setInfo('');
        preparing.current = null;
      }
    }
    setBusy(request.type);
    const response = await accountRequest(request, revision);
    if (request.type === 'logout') {
      if (!response.error) {
        close();
        return;
      }
      if (response.error === 'logout_offline') {
        setRevision(undefined);
        show('login');
      }
    }
    if (response.error) {
      setError(response.error);
      setRetryAt(response.retryAt);
      setBusy(undefined);
      return;
    }
    const next = response.account;
    if (!next) {
      setBusy(undefined);
      return;
    }
    setRevision(next.revision);
    if (response.backup) {
      show('backup');
      setBackup({ key: response.backup, owner: next.publicKey });
    } else if (next.pending) {
      show('verify');
    } else {
      show('manage');
      if (request.type === 'profile') setInfo(t('profile_connection_checked'));
      if (request.type === 'import') setInfo(t('your_key_is_ready_to_sign_edits'));
      const signup = request.type === 'signup' || (request.type === 'verify' && account?.pending?.kind === 'signup');
      if ((signup || request.type === 'login') && (next.ownNode || next.login?.service.node)) {
        setBusy('profile');
        const hosted = await accountRequest({ type: 'profile', action: signup ? 'create' : 'lookup' }, next.revision);
        if (hosted.account) setRevision(hosted.account.revision);
        if (hosted.error) setError(hosted.error);
        setRetryAt(hosted.retryAt);
      }
    }
    setBusy(undefined);
  };

  function verification(event: Form) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = field(data, 'password');
    const pending = account!.pending!;
    if ((event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'resend') {
      if (!password) {
        event.currentTarget.querySelector('input')?.focus();
        return;
      }
      void submit({ type: pending.kind, email: pending.email, service: pending.service, password, mfaCode: field(data, 'mfa') });
    } else void submit({ type: 'verify', password, code: field(data, 'code') });
  }
  if (stale) {
    return (
      <ToolDialog title={t('bitsocial_account')} done={t('close')} close={close} className='account-dialog'>
        <p role='alert'>{accountError('account_changed')}</p>
      </ToolDialog>
    );
  }
  return (
    <ToolDialog title={titles[view]()} done={t('close')} close={close} locked={locked} className='account-dialog'>
      <div className='account-content' key={view}>
        {unavailable && <p role='alert'>{accountError('storage_failed')}</p>}
        {(view === 'signup' || view === 'login' || view === 'credentials') && (
          <LoginForm
            mode={view}
            account={account}
            host={host}
            setHost={setHost}
            submit={submit}
            show={show}
            busy={!!busy || !!info}
            error={error}
            clearError={() => setError(undefined)}
          />
        )}
        {view === 'import' && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submit({ type: 'import', key: field(new FormData(event.currentTarget), 'backup') });
            }}
          >
            <p>{t('restore_your_signing_identity_on_this_device')}</p>
            <label>
              {t('bitsocial_backup_key')}
              <input name='backup' type='password' required autoComplete='off' spellCheck={false} />
            </label>
            <button type='submit' className='fork-primary' disabled={!!busy}>
              {t('import_key')}
            </button>
          </form>
        )}
        {view === 'verify' && account?.pending && (
          <form onSubmit={verification}>
            <p>{account.pending.kind === 'signup' ? t('your_account_does_not_exist_until_you') : t('your_previous_email_and_password_still_work')}</p>
            <p>{t('code_sent', { email: account.pending.email, host: account.pending.service.host })}</p>
            <label>
              {t('password')}
              <input name='password' type='password' autoComplete='current-password' required />
            </label>
            <label>
              {t('verification_code')}
              <input name='code' autoComplete='one-time-code' autoCapitalize='off' required />
            </label>
            {(error === 'mfa_required' || error === 'invalid_mfa') && <Mfa />}
            <button type='submit' className='fork-primary' disabled={!!busy}>
              {t('verify_email')}
            </button>
            <button className='text-button' type='submit' value='resend' formNoValidate disabled={!!busy}>
              {t('send_a_new_code')}
            </button>
            <button className='text-button' type='button' disabled={!!busy} onClick={() => show(account.pending!.kind)}>
              {t('change_email_or_password')}
            </button>
          </form>
        )}
        {account && view === 'manage' && <AccountPanel account={account} busy={!!busy} submit={submit} show={show} />}
        {account && view === 'backup' && backup?.owner === account.publicKey && (
          <>
            <p>{t('anyone_with_this_key_can_sign_as')}</p>
            <label>
              {t('bitsocial_backup_key')}
              <input readOnly autoComplete='off' spellCheck={false} className='key' value={backup.key} onFocus={(event) => event.currentTarget.select()} />
            </label>
            <div className='account-actions'>
              {!account.backedUp && (
                <button className='fork-primary' type='button' disabled={!!busy} onClick={() => void submit({ type: 'backup-saved' })}>
                  {t('account_backed_up')}
                </button>
              )}
              <button className='text-button' type='button' disabled={!!busy} onClick={() => show('manage')}>
                {t('hide_key')}
              </button>
            </div>
          </>
        )}
        {account && view === 'node' && <NodeForm account={account} busy={!!busy} submit={submit} />}
        {account && view === 'logout' && (
          <>
            <p>{t('this_removes_the_bitsocial_key_and_session')}</p>
            {!account.login ? <p>{t('keep_a_backup_first_without_a_working')}</p> : !account.backedUp && <p>{t('account_confirm_backup')}</p>}
            <button type='button' className='fork-primary' disabled={!!busy} onClick={() => void submit({ type: 'logout' })}>
              {t('sign_out_on_this_device')}
            </button>
          </>
        )}
        {busy && <p role='status'>{busy === 'profile' ? t('connecting_to_the_profile_host') : t('working')}</p>}
        {info && <p role='status'>{info}</p>}
        {error && <p role='alert'>{accountError(error, retryAt)}</p>}
        {!busy && view !== 'manage' && view !== 'backup' && (account || view === 'import') && (
          <button type='button' className='text-button' onClick={() => show(account ? 'manage' : 'login')}>
            {account ? t('back_to_account') : t('back_to_login')}
          </button>
        )}
      </div>
    </ToolDialog>
  );
}

function Mfa() {
  const { t } = useTranslation();
  return (
    <label>
      {t('authenticator_code')}
      <input name='mfa' inputMode='numeric' autoComplete='one-time-code' required />
    </label>
  );
}

function LoginForm({
  mode,
  account,
  host,
  setHost,
  submit,
  show,
  busy,
  error,
  clearError,
}: {
  mode: 'signup' | 'login' | 'credentials';
  account?: Account;
  host: string;
  setHost: (host: string) => void;
  submit: Submit;
  show: (view: View) => void;
  busy: boolean;
  error?: Failure;
  clearError: () => void;
}) {
  const { t } = useTranslation();
  const pinned = account?.pending?.service ?? account?.login?.service;
  const [discovery, setDiscovery] = useState<{ service?: AccountService; error?: Failure }>();
  const [attempt, retry] = useState(0);
  const [mfa, setMfa] = useState(false);
  const service = pinned ?? discovery?.service;
  const signup = mode === 'signup';
  const login = mode === 'login';
  const [onDevice, setOnDevice] = useState(false);
  // Kept when someone switches between signing up by email and an account on the device.
  const [name, setName] = useState('');
  const [email, setEmail] = useState(account?.pending?.email ?? account?.login?.email ?? '');
  const localSignup = signup && !account && (onDevice || (!service && (!host || (!!discovery && discovery.error !== 'invalid_service'))));
  useEffect(() => {
    if (pinned || !host) return;
    const controller = new AbortController();
    void accountRequest({ type: 'discover', host }, undefined, controller.signal).then((result) => {
      if (!controller.signal.aborted) setDiscovery(result);
    });
    return () => controller.abort();
  }, [host, attempt, pinned]);
  function discover(value: string) {
    setHost(value.trim());
    setMfa(false);
    setOnDevice(false);
    setDiscovery(undefined);
    retry((n) => n + 1);
  }
  function send(event: Form) {
    event.preventDefault();
    if (!service || busy) return;
    const data = new FormData(event.currentTarget);
    void submit({ type: mode, service, email: field(data, 'email'), password: field(data, 'password'), name: field(data, 'name'), mfaCode: field(data, 'mfa') });
  }
  return (
    <>
      {login && host && <p>{t('use_the_same_bitsocial_account_as_forum')}</p>}
      {!host && <p>{t('email_accounts_not_open')}</p>}
      {signup && !localSignup && <p>{t('use_one_identity_across_bitsocial_apps_your')}</p>}
      {mode === 'credentials' && <p>{t('use_your_current_signing_key_to_set')}</p>}
      {host && !service && !discovery && !localSignup && <p role='status'>{t('checking_the_account_service')}</p>}
      {!service && discovery && (
        <div className='service-error'>
          {localSignup ? (
            <p role='status'>{t('local_signup_unavailable')}</p>
          ) : (
            <p role='alert'>
              {discovery.error === 'invalid_service' || account ? accountError(discovery.error ?? 'request_failed') : t('this_account_service_is_unavailable_you_can')}
            </p>
          )}
          <button type='button' disabled={busy} className='text-button' onClick={() => discover(host)}>
            {t('retry_connection')}
          </button>
        </div>
      )}
      {localSignup && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit({ type: 'create-local', name: field(new FormData(event.currentTarget), 'name') });
          }}
        >
          <label>
            {t('public_display_name')}
            <input type='text' name='name' autoComplete='nickname' maxLength={48} value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <p className='account-note'>{t('local_key_explanation')}</p>
          <button className='fork-primary' type='submit' disabled={busy}>
            {t('create_account')}
          </button>
        </form>
      )}
      {service && !localSignup && (
        <form onSubmit={send} key={service.api}>
          <fieldset disabled={busy}>
            {signup && !account && (
              <label>
                {t('public_display_name')}
                <input type='text' name='name' autoComplete='nickname' maxLength={48} value={name} onChange={(event) => setName(event.target.value)} />
              </label>
            )}
            <label>
              {t('email')}
              <input
                name='email'
                type='text'
                inputMode='email'
                autoCapitalize='off'
                spellCheck={false}
                autoComplete='username'
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label>
              {login ? t('password') : t('new_password')}
              <input name='password' type='password' autoComplete={login ? 'current-password' : 'new-password'} required />
            </label>
            {!login && <p className='account-note'>{t('use_at_least_eight_characters_the_service')}</p>}
            {!signup &&
              (mfa || error === 'mfa_required' || error === 'invalid_mfa' ? (
                <Mfa />
              ) : (
                <button className='text-button' type='button' onClick={() => setMfa(true)}>
                  {t('use_an_authenticator_code')}
                </button>
              ))}
            <button className='fork-primary' type='submit'>
              {login ? t('log_in') : signup ? t('create_account') : t('save_login')}
            </button>
          </fieldset>
        </form>
      )}
      <div className='account-service'>
        {(host || pinned) && (
          <span>
            {host === defaultHost && !pinned ? 'Forge RPC' : t('account_service')} · <bdi>{service?.host ?? host.replace(/^wss?:\/\//, '')}</bdi>
          </span>
        )}
        {!pinned && (
          <details>
            <summary>{t(host ? 'change_service' : 'use_an_account_service')}</summary>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                discover(field(new FormData(event.currentTarget), 'host'));
              }}
            >
              <label>
                {t('service_host')}
                <input required name='host' autoCapitalize='off' defaultValue={host.replace(/^wss?:\/\//, '')} spellCheck={false} />
              </label>
              <p className='account-note'>{t('only_use_a_service_you_trust_a')}</p>
              <button className='text-button' type='submit' disabled={busy}>
                {t('connect_to_service')}
              </button>
            </form>
          </details>
        )}
      </div>
      {!account && (
        <div className='account-actions'>
          {host && (
            <button className='text-button' disabled={busy} type='button' onClick={() => show(login ? 'signup' : 'login')}>
              {login ? t('create_an_account') : t('already_have_an_account_log_in')}
            </button>
          )}
          {/* Also while the service has not answered, which can take half a minute. */}
          {signup && !account && (service || (host && !discovery)) && (
            <button
              className='text-button'
              disabled={busy}
              type='button'
              onClick={() => {
                clearError();
                setOnDevice(!onDevice);
              }}
            >
              {t(onDevice ? 'sign_up_by_email' : 'continue_without_email')}
            </button>
          )}
          <button className='text-button' disabled={busy} type='button' onClick={() => show('import')}>
            {t('use_a_backup_key')}
          </button>
        </div>
      )}
    </>
  );
}

function AccountPanel({ account, busy, submit, show }: { account: Account; busy: boolean; submit: Submit; show: (view: View) => void }) {
  const { t } = useTranslation();
  const { login, profile, ownNode, pending, name, address } = account;
  const node = ownNode ?? login?.service.node;
  return (
    <>
      <div className='profile-owner'>
        <h3>
          <bdi>{name || t('bitsocial_identity')}</bdi>
        </h3>
        {login && (
          <p>
            <bdi>{login.email}</bdi> · <bdi>{login.service.host}</bdi>
          </p>
        )}
        <p>{t('public_address')}</p>
        <code dir='ltr'>{address}</code>
      </div>
      <p>{t('edits_and_issues_use_this_key_your')}</p>
      {pending && (
        <button className='fork-primary' type='button' disabled={busy} onClick={() => show('verify')}>
          {t('finish_email_verification')}
        </button>
      )}
      <section>
        <h3>{t('backup_and_login')}</h3>
        {!account.backedUp && <p>{login ? t('save_your_key_now_its_the_only') : t('local_key_reminder')}</p>}
        <div className='account-actions'>
          <button className='text-button' type='button' disabled={busy} onClick={() => void submit({ type: 'export' })}>
            {t('show_backup_key')}
          </button>
          {login?.service.settings && (
            <a href={login.service.settings} target='_blank' rel='noopener noreferrer'>
              {t('account_service_endpoint', { host: new URL(login.service.settings).host })} ↗
            </a>
          )}
          {!pending && (
            <button className='text-button' type='button' disabled={busy} onClick={() => show('credentials')}>
              {login ? t('change_email_or_password') : t('recover_email_login')}
            </button>
          )}
          {!pending && !login && (
            <>
              <button className='text-button' type='button' disabled={busy} onClick={() => show('login')}>
                {t('log_in_with_this_key')}
              </button>
              <button className='text-button' type='button' disabled={busy} onClick={() => show('signup')}>
                {t('register_this_key')}
              </button>
            </>
          )}
        </div>
      </section>
      <details open={!!profile?.started || !!node}>
        <summary>{t('profile_hosting')}</summary>
        {profile?.started && <p className='profile-status'>{t('profile_running', { host: new URL(profile.node).host })}</p>}
        {node && !profile?.started && !busy && <p>{t('profile_not_running', { host: new URL(node).host })}</p>}
        {!node && <p>{t('your_identity_can_sign_edits_without_a')}</p>}
        <div className='account-actions'>
          {node && !profile?.started && (
            <button className='text-button' type='button' disabled={busy} onClick={() => void submit({ type: 'profile', action: 'create' })}>
              {t('start_profile')}
            </button>
          )}
          {node && (
            <button className='text-button' type='button' disabled={busy} onClick={() => void submit({ type: 'profile', action: 'lookup' })}>
              {t('check_profile')}
            </button>
          )}
          <button className='text-button' type='button' disabled={busy} onClick={() => show('node')}>
            {t('use_your_own_node')}
          </button>
        </div>
      </details>
      <button type='button' className='text-button' disabled={busy} onClick={() => show('logout')}>
        {t('sign_out')}
      </button>
    </>
  );
}

function NodeForm({ account, busy, submit }: { account: Account; busy: boolean; submit: Submit }) {
  const { t } = useTranslation();
  const [move, setMove] = useState(!!account.profile?.started);
  const [useService, setUseService] = useState(false);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const own = useService ? null : { node: field(form, 'node'), authKey: field(form, 'authKey') };
        void submit({ type: 'profile', action: move ? 'rotate' : 'create', own });
      }}
    >
      <p>{t('use_a_bitsocial_rpc_node_you_trust')}</p>
      {account.ownNode && account.login?.service.node && (
        <label className='inline-choice'>
          <input type='checkbox' checked={useService} onChange={(event) => setUseService(event.target.checked)} />
          {t('return_to_the_account_services_node')}
        </label>
      )}
      {!useService && (
        <>
          <label>
            {t('websocket_origin')}
            <input required type='url' name='node' placeholder='wss://' autoComplete='off' defaultValue={account.ownNode} />
          </label>
          <label>
            {t('node_auth_key')}
            <input required type='password' name='authKey' autoComplete='off' />
          </label>
        </>
      )}
      <label className='inline-choice'>
        <input type='checkbox' disabled={!!account.profile?.started} checked={move} onChange={(event) => setMove(event.target.checked)} />
        {t('move_an_existing_profile')}
      </label>
      <p className='account-note'>{t('a_move_redirects_your_profile_to_the')}</p>
      <button type='submit' className='fork-primary' disabled={busy}>
        {move ? t('move_profile') : t('create_profile')}
      </button>
    </form>
  );
}

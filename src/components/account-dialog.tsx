import { useEffect, useRef, useState, type FormEvent } from 'react';
import { accountRequest, defaultHost, useAccount } from '../lib/accounts/client';
import type { AccountService } from '../lib/accounts/bsip26';
import { accountError } from '../lib/accounts/errors';
import type { Failure, Request } from '../lib/accounts/messages';
import type { Account } from '../lib/accounts/vault';
import { getTurnstileToken } from '../lib/accounts/turnstile';
import { ToolDialog } from './tool-dialog';

const titles = {
  signup: 'Create a Bitsocial account',
  login: 'Log in to Bitsocial',
  manage: 'Bitsocial account',
  import: 'Use a backup key',
  credentials: 'Set email and password',
  verify: 'Verify your email',
  backup: 'Your backup key',
  node: 'Use your own node',
  logout: 'Sign out of Bitsocial?',
};
type View = keyof typeof titles;
type Submit = (request: Request) => Promise<void>;
type Form = FormEvent<HTMLFormElement>;
const field = (form: FormData, name: string) => String(form.get(name) ?? '');

export default function AccountDialog({ initial, close }: { initial: 'login' | 'signup' | 'manage'; close: () => void }) {
  const { account, unavailable } = useAccount();
  const [screen, setScreen] = useState<View>(account?.pending ? 'verify' : initial);
  const [busy, setBusy] = useState<Request['type']>();
  const [error, setError] = useState<Failure>();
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
  useEffect(() => () => preparing.current?.abort(), []);

  function show(next: View) {
    setError(undefined);
    setInfo('');
    setBackup(undefined);
    setScreen(next);
  }

  const submit: Submit = async (request) => {
    if (busy || preparing.current) return;
    setError(undefined);
    setInfo('');
    if (request.type === 'signup' && request.service.antispam?.type === 'turnstile') {
      const controller = new AbortController();
      preparing.current = controller;
      setInfo('Checking your browser…');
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
    const response = await accountRequest(request, account?.revision);
    if (request.type === 'logout') {
      if (!response.error) {
        close();
        return;
      }
      if (response.error === 'logout_offline') show('login');
    }
    if (response.error) {
      setError(response.error);
      setBusy(undefined);
      return;
    }
    const next = response.account;
    if (!next) {
      setBusy(undefined);
      return;
    }
    if (response.backup) {
      show('backup');
      setBackup({ key: response.backup, owner: next.publicKey });
    } else if (next.pending) {
      show('verify');
    } else {
      show('manage');
      if (request.type === 'profile') setInfo('Profile connection checked.');
      if (request.type === 'import') setInfo('Your key is ready to sign edits on this device.');
      const signup = request.type === 'signup' || (request.type === 'verify' && account?.pending?.kind === 'signup');
      if ((signup || request.type === 'login') && (next.ownNode || next.login?.service.node)) {
        setBusy('profile');
        const hosted = await accountRequest({ type: 'profile', action: signup ? 'create' : 'lookup' }, next.revision);
        if (hosted.error) setError(hosted.error);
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
  return (
    <ToolDialog title={titles[view]} done='Close' close={close} locked={locked} className='account-dialog'>
      <div className='account-content' key={view}>
        {unavailable && <p role='alert'>{accountError('storage_failed')}</p>}
        {(view === 'signup' || view === 'login' || view === 'credentials') && (
          <LoginForm mode={view} account={account} submit={submit} show={show} busy={!!busy || !!info} error={error} />
        )}
        {view === 'import' && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submit({ type: 'import', key: field(new FormData(event.currentTarget), 'backup') });
            }}
          >
            <p>Restore your signing identity on this device. Your key stays here. You can reconnect an email login afterward.</p>
            <label>
              Bitsocial backup key
              <input name='backup' type='password' required autoComplete='off' spellCheck={false} />
            </label>
            <button type='submit' className='fork-primary' disabled={!!busy}>
              Import key
            </button>
          </form>
        )}
        {view === 'verify' && account?.pending && (
          <form onSubmit={verification}>
            <p>
              {account.pending.kind === 'signup'
                ? 'Your account does not exist until you enter the code.'
                : 'Your previous email and password still work until you enter the code.'}
            </p>
            <p>
              Check <bdi>{account.pending.email}</bdi> for a code from <bdi>{account.pending.service.host}</bdi>.
            </p>
            <label>
              Password
              <input name='password' type='password' autoComplete='current-password' required />
            </label>
            <label>
              Verification code
              <input name='code' autoComplete='one-time-code' autoCapitalize='off' required />
            </label>
            {(error === 'mfa_required' || error === 'invalid_mfa') && <Mfa />}
            <button type='submit' className='fork-primary' disabled={!!busy}>
              Verify email
            </button>
            <button className='text-button' type='submit' value='resend' formNoValidate disabled={!!busy}>
              Send a new code
            </button>
          </form>
        )}
        {account && view === 'manage' && <AccountPanel account={account} busy={!!busy} submit={submit} show={show} />}
        {account && view === 'backup' && backup?.owner === account.publicKey && (
          <>
            <p>Anyone with this key can sign as you and change your login. Store it in a password manager. Never send it to anyone.</p>
            <label>
              Bitsocial backup key
              <input readOnly autoComplete='off' spellCheck={false} className='key' value={backup.key} onFocus={(event) => event.currentTarget.select()} />
            </label>
            <button className='fork-primary' type='button' onClick={() => show('manage')}>
              Hide key
            </button>
          </>
        )}
        {account && view === 'node' && <NodeForm account={account} busy={!!busy} submit={submit} />}
        {account && view === 'logout' && (
          <>
            <p>This removes the Bitsocial key and session from this browser. Your library, follows and guest edits stay on the device.</p>
            {(!account.backedUp || !account.login) && <p>Keep a backup first. Without a working login or a backup, you will lose access to this identity.</p>}
            <button type='button' className='fork-primary' disabled={!!busy} onClick={() => void submit({ type: 'logout' })}>
              Sign out on this device
            </button>
          </>
        )}
        {busy && <p role='status'>{busy === 'profile' ? 'Connecting to the profile host…' : 'Working…'}</p>}
        {info && <p role='status'>{info}</p>}
        {error && <p role='alert'>{accountError(error)}</p>}
        {!busy && view !== 'manage' && view !== 'backup' && (account || view === 'import') && (
          <button type='button' className='text-button' onClick={() => show(account ? 'manage' : 'login')}>
            {account ? 'Back to account' : 'Back to login'}
          </button>
        )}
      </div>
    </ToolDialog>
  );
}

function Mfa() {
  return (
    <label>
      Authenticator code
      <input name='mfa' inputMode='numeric' autoComplete='one-time-code' required />
    </label>
  );
}

function LoginForm({
  mode,
  account,
  submit,
  show,
  busy,
  error,
}: {
  mode: 'signup' | 'login' | 'credentials';
  account?: Account;
  submit: Submit;
  show: (view: View) => void;
  busy: boolean;
  error?: Failure;
}) {
  const pinned = account?.login?.service;
  const [host, setHost] = useState(defaultHost);
  const [discovery, setDiscovery] = useState<{ service?: AccountService; error?: Failure }>();
  const [attempt, retry] = useState(0);
  const [mfa, setMfa] = useState(false);
  const service = pinned ?? discovery?.service;
  const signup = mode === 'signup';
  const login = mode === 'login';
  useEffect(() => {
    if (pinned) return;
    const controller = new AbortController();
    void accountRequest({ type: 'discover', host }, undefined, controller.signal).then((result) => {
      if (!controller.signal.aborted) setDiscovery(result);
    });
    return () => controller.abort();
  }, [host, attempt, pinned]);
  function discover(value: string) {
    setHost(value.trim());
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
      {login && <p>Use the same Bitsocial account as Forum or Seedit. Your edits are signed on this device.</p>}
      {signup && <p>Use one identity across Bitsocial apps. Your profile name will be public. Your email stays out of your edits.</p>}
      {mode === 'credentials' && <p>Use your current signing key to set a login. Changing your login ends earlier sessions on this service.</p>}
      {!service && !discovery && <p role='status'>Checking the account service…</p>}
      {!service && discovery && (
        <div className='service-error'>
          <p role='alert'>
            {discovery.error === 'invalid_service'
              ? accountError(discovery.error)
              : 'This account service is unavailable. You can still read and sign edits as a guest or use your backup key.'}
          </p>
          <button type='button' className='text-button' onClick={() => discover(host)}>
            Retry connection
          </button>
        </div>
      )}
      {service && (
        <form onSubmit={send} key={service.api}>
          <fieldset disabled={busy}>
            {signup && !account && (
              <label>
                Public display name
                <input type='text' name='name' autoComplete='nickname' maxLength={48} />
              </label>
            )}
            <label>
              Email
              <input
                name='email'
                type='text'
                inputMode='email'
                autoCapitalize='off'
                spellCheck={false}
                autoComplete='username'
                defaultValue={account?.login?.email}
                required
              />
            </label>
            <label>
              {login ? 'Password' : 'New password'}
              <input name='password' type='password' autoComplete={login ? 'current-password' : 'new-password'} required />
            </label>
            {!login && (
              <p className='account-note'>Use at least eight characters. The service cannot recover a forgotten password. Save your backup key after signing up.</p>
            )}
            {!signup &&
              (mfa || error === 'mfa_required' || error === 'invalid_mfa' ? (
                <Mfa />
              ) : (
                <button className='text-button' type='button' onClick={() => setMfa(true)}>
                  Use an authenticator code
                </button>
              ))}
            <button className='fork-primary' type='submit'>
              {login ? 'Log in' : signup ? 'Create account' : 'Save login'}
            </button>
          </fieldset>
        </form>
      )}
      <div className='account-service'>
        <span>
          {host === defaultHost && !pinned ? 'Forge RPC' : 'Account service'} · <bdi>{service?.host ?? host.replace(/^wss?:\/\//, '')}</bdi>
        </span>
        {!pinned && (
          <details>
            <summary>Change service</summary>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                discover(field(new FormData(event.currentTarget), 'host'));
              }}
            >
              <label>
                Service host
                <input required name='host' autoCapitalize='off' defaultValue={host.replace(/^wss?:\/\//, '')} spellCheck={false} />
              </label>
              <p className='account-note'>Only use a service you trust. A login belongs to the service where you created it.</p>
              <button className='text-button' type='submit' disabled={busy}>
                Connect to service
              </button>
            </form>
          </details>
        )}
      </div>
      {!account && (
        <div className='account-actions'>
          <button className='text-button' disabled={busy} type='button' onClick={() => show(login ? 'signup' : 'login')}>
            {login ? 'Create an account' : 'Already have an account? Log in'}
          </button>
          <button className='text-button' disabled={busy} type='button' onClick={() => show('import')}>
            Use a backup key
          </button>
        </div>
      )}
    </>
  );
}

function AccountPanel({ account, busy, submit, show }: { account: Account; busy: boolean; submit: Submit; show: (view: View) => void }) {
  const { login, profile, ownNode, pending, name, address } = account;
  const node = ownNode ?? login?.service.node;
  return (
    <>
      <div className='profile-owner'>
        <h3>
          <bdi>{name || 'Bitsocial identity'}</bdi>
        </h3>
        {login && (
          <p>
            <bdi>{login.email}</bdi> · <bdi>{login.service.host}</bdi>
          </p>
        )}
        <p>Public address</p>
        <code dir='ltr'>{address}</code>
      </div>
      <p>Edits and issues use this key. Your library, groups and reading preferences stay in this browser.</p>
      {pending && (
        <button className='fork-primary' type='button' disabled={busy} onClick={() => show('verify')}>
          Finish email verification
        </button>
      )}
      <section>
        <h3>Backup and login</h3>
        {!account.backedUp && <p>Save your key now. It’s the only way to recover a forgotten password.</p>}
        <div className='account-actions'>
          <button className='text-button' type='button' disabled={busy} onClick={() => void submit({ type: 'export' })}>
            Show backup key
          </button>
          {!pending && (
            <button className='text-button' type='button' disabled={busy} onClick={() => show('credentials')}>
              {login ? 'Change email or password' : 'Recover email login'}
            </button>
          )}
          {!pending && !login && (
            <>
              <button className='text-button' type='button' disabled={busy} onClick={() => show('login')}>
                Log in with this key
              </button>
              <button className='text-button' type='button' disabled={busy} onClick={() => show('signup')}>
                Register this key
              </button>
            </>
          )}
        </div>
      </section>
      <section>
        <h3>Profile hosting</h3>
        {profile?.started && (
          <p className='profile-status'>
            Profile running on <bdi>{new URL(profile.node).host}</bdi>
          </p>
        )}
        {node && !profile?.started && !busy && (
          <p>
            No running profile confirmed on <bdi>{new URL(node).host}</bdi>.
          </p>
        )}
        {!node && <p>Your identity can sign edits without a profile host.</p>}
        <div className='account-actions'>
          {node && !profile?.started && (
            <button className='text-button' type='button' disabled={busy} onClick={() => void submit({ type: 'profile', action: 'create' })}>
              Start profile
            </button>
          )}
          {node && (
            <button className='text-button' type='button' disabled={busy} onClick={() => void submit({ type: 'profile', action: 'lookup' })}>
              Check profile
            </button>
          )}
          <button className='text-button' type='button' disabled={busy} onClick={() => show('node')}>
            Use your own node
          </button>
        </div>
      </section>
      <button type='button' className='text-button' disabled={busy} onClick={() => show('logout')}>
        Sign out
      </button>
    </>
  );
}

function NodeForm({ account, busy, submit }: { account: Account; busy: boolean; submit: Submit }) {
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
      <p>Use a Bitsocial RPC node you trust. This keeps your address and login. Only the node’s own auth key goes to it.</p>
      {account.ownNode && account.login?.service.node && (
        <label className='inline-choice'>
          <input type='checkbox' checked={useService} onChange={(event) => setUseService(event.target.checked)} />
          Return to the account service’s node
        </label>
      )}
      {!useService && (
        <>
          <label>
            WebSocket origin
            <input required type='url' name='node' placeholder='wss://' autoComplete='off' defaultValue={account.ownNode} />
          </label>
          <label>
            Node auth key
            <input required type='password' name='authKey' autoComplete='off' />
          </label>
        </>
      )}
      <label className='inline-choice'>
        <input type='checkbox' disabled={!!account.profile?.started} checked={move} onChange={(event) => setMove(event.target.checked)} />
        Move an existing profile
      </label>
      <p className='account-note'>A move redirects your profile to the new node. It does not copy old posts. Only create a new profile if this key has never had one.</p>
      <button type='submit' className='fork-primary' disabled={busy}>
        {move ? 'Move profile' : 'Create profile'}
      </button>
    </form>
  );
}

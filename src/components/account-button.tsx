import { lazy, Suspense, useState } from 'react';
import { useAccount } from '../lib/accounts/client';
import { shortAddress } from './signing-identity';

const AccountDialog = lazy(() => import('./account-dialog'));

export function AccountButton() {
  const { ready, account } = useAccount();
  const [open, setOpen] = useState<'login' | 'signup' | 'manage'>();
  return (
    <>
      {!account && (
        <button className='create-account' type='button' aria-haspopup='dialog' disabled={!ready} onClick={() => setOpen('signup')}>
          Create account
        </button>
      )}
      <button
        type='button'
        className='account-button'
        aria-haspopup='dialog'
        disabled={!ready}
        aria-label={account ? 'Bitsocial account' : undefined}
        onClick={() => setOpen(account ? 'manage' : 'login')}
      >
        {account ? (
          <>
            <span aria-hidden='true' className='account-monogram'>
              {account.name ? Array.from(account.name)[0].toUpperCase() : 'B'}
            </span>
            <bdi>{account.name || shortAddress(account.address)}</bdi>
          </>
        ) : (
          'Log in'
        )}
      </button>
      {open && (
        <Suspense
          fallback={
            <span role='status' className='visually-hidden'>
              Opening account…
            </span>
          }
        >
          <AccountDialog initial={open} close={() => setOpen(undefined)} />
        </Suspense>
      )}
    </>
  );
}

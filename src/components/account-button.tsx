import { useTranslation } from 'react-i18next';
import { lazy, Suspense, useState } from 'react';
import { defaultHost, useAccount } from '../lib/accounts/client';
import { shortAddress } from './signing-identity';

const AccountDialog = lazy(() => import('./account-dialog'));

export function AccountButton() {
  const { t } = useTranslation();
  const { ready, account } = useAccount();
  const [open, setOpen] = useState<'login' | 'signup' | 'manage'>();
  return (
    <>
      {!account && defaultHost && (
        <button className='create-account' type='button' aria-haspopup='dialog' disabled={!ready} onClick={() => setOpen('signup')}>
          {t('create_account')}
        </button>
      )}
      <button
        type='button'
        className='account-button'
        aria-haspopup='dialog'
        disabled={!ready}
        aria-label={t(account ? 'bitsocial_account' : defaultHost ? 'log_in' : 'create_account')}
        onClick={() => setOpen(account ? 'manage' : defaultHost ? 'login' : 'signup')}
      >
        {account ? (
          <>
            <span aria-hidden='true' className='account-monogram'>
              {account.name ? Array.from(account.name)[0].toUpperCase() : 'B'}
            </span>
            <bdi>{account.name || shortAddress(account.address)}</bdi>
          </>
        ) : (
          <>
            <svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' strokeWidth='1.6' aria-hidden='true'>
              <circle cx='10' cy='6.5' r='3.5' />
              <path d='M3 17.5c.8-3.6 3.5-5.5 7-5.5s6.2 1.9 7 5.5' />
            </svg>
            <span>{t(defaultHost ? 'log_in' : 'create_account')}</span>
          </>
        )}
      </button>
      {open && (
        <Suspense
          fallback={
            <span role='status' className='visually-hidden'>
              {t('opening_account')}
            </span>
          }
        >
          <AccountDialog initial={open} close={() => setOpen(undefined)} />
        </Suspense>
      )}
    </>
  );
}

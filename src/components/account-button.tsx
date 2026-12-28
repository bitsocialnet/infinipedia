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
        aria-label={account ? t('bitsocial_account') : undefined}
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
          t(defaultHost ? 'log_in' : 'your_key')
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

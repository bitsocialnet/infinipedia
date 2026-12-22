import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { useAccount } from '../lib/accounts/client';

export function shortAddress(address: string) {
  return address.slice(0, 10) + '…' + address.slice(-6);
}

// A form opened before a tab signs in or out must not silently publish as a
// different identity. Let the writer keep their draft while reviewing the change.
export function useDraftSigner() {
  const { t } = useTranslation();
  const { ready, account } = useAccount();
  const key = account?.publicKey ?? null;
  const [expected, setExpected] = useState(ready ? key : undefined);
  if (ready && expected === undefined) setExpected(key);
  const changed = ready && expected !== undefined && expected !== key;
  return {
    account,
    blocked: !ready || expected !== key,
    notice: changed ? (
      <p role='alert'>
        {t('your_signing_identity_changed')}{' '}
        <button type='button' className='text-button' onClick={() => setExpected(key)}>
          {account ? t('use_account', { address: shortAddress(account.address) }) : t('use_the_guest_key')}
        </button>
      </p>
    ) : (
      account && <p className='signer-notice'>{t('signing_identity', { address: shortAddress(account.address) })}</p>
    ),
  };
}

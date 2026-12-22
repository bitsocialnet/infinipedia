import { useState } from 'react';
import { useAccount } from '../lib/accounts/client';

export function shortAddress(address: string) {
  return address.slice(0, 10) + '…' + address.slice(-6);
}

// A form opened before a tab signs in or out must not silently publish as a
// different identity. Let the writer keep their draft while reviewing the change.
export function useDraftSigner() {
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
        Your signing identity changed.{' '}
        <button type='button' className='text-button' onClick={() => setExpected(key)}>
          {account ? 'Use ' + shortAddress(account.address) : 'Use the guest key'}
        </button>
      </p>
    ) : (
      account && (
        <p className='signer-notice'>
          Signing with Bitsocial <bdi>{shortAddress(account.address)}</bdi>
        </p>
      )
    ),
  };
}

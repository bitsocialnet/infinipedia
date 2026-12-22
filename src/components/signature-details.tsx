import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { decode } from '../lib/base64url';

function Address({ publicKey }: { publicKey: string }) {
  const { t } = useTranslation();
  const [address, setAddress] = useState('');
  useEffect(() => {
    // The verified key is always available. Load libp2p only for readers
    // inspecting a signature, with no request to a profile or account service.
    void import('../lib/accounts/address').then(({ bitsocialAddress }) => setAddress(bitsocialAddress(decode(publicKey)))).catch(() => {});
  }, [publicKey]);
  if (!address) return null;
  return (
    <>
      <p>{t('signing_address')}</p>
      <code className='signing-address' dir='ltr'>
        {address}
      </code>
    </>
  );
}

export function SignatureDetails({
  summary,
  description,
  publicKey,
  className = 'fork-detail',
  children,
}: {
  summary: string;
  description: string;
  publicKey: string;
  className?: string;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <details className={className} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>{summary}</summary>
      <p>{description}</p>
      <p>{t('ed25519_public_key')}</p>
      <code dir='ltr'>{publicKey}</code>
      {open && <Address key={publicKey} publicKey={publicKey} />}
      {children}
    </details>
  );
}

import { useTranslation } from 'react-i18next';
import identity from '../data/planetary-identity.json';
import { refreshEdition, useEdition } from '../lib/edition-store';

export function EditionStatus() {
  const { t } = useTranslation();
  const { edition, status, retryAt } = useEdition();
  return (
    <div className='edition-status'>
      <p aria-live='polite'>
        {status === 'loading' && t('verifying_the_included_edition')}
        {status === 'checking' && t('checking_for_a_newer_signed_edition')}
        {status === 'current' && t('up_to_date_with_the_publisher')}
        {status === 'included' && t('showing_the_verified_edition_included_with_infinipedia')}
        {status === 'saved' && t('showing_the_last_verified_edition_saved_in')}
        {retryAt > 0 ? (
          <>
            {t('gateway_rate_limit_check_again_after')} {new Date(retryAt).toLocaleTimeString(document.documentElement.lang)}.{' '}
            {edition ? t('showing_the_last_verified_edition') : t('no_verified_edition_is_available')}
          </>
        ) : (
          status === 'unavailable' && (edition ? t('publisher_unavailable_or_update_unverified_showing_the') : t('no_verified_edition_is_available'))
        )}
      </p>
      <button type='button' className='text-button' onClick={() => void refreshEdition(true)} disabled={status === 'checking' || status === 'loading' || retryAt > 0}>
        {t('check_for_updates')}
      </button>
      <p>{t('ed25519_public_key')}</p>
      <code>{identity.publicKey}</code>
      <p>{t('ipns_address')}</p>
      <code>{identity.ipns}</code>
    </div>
  );
}

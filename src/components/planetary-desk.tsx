import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { planetaryTitles } from '../data/planetary-baselines';
import identity from '../data/planetary-identity.json';
import { pathForTitle } from '../lib/article';
import { refreshEdition, useEdition } from '../lib/edition-store';
import { toggleFollow, useFollows } from '../lib/follows';

export function EditionStatus() {
  const { t } = useTranslation();
  const { edition, status, retryAt } = useEdition();
  const latest = edition?.entries.at(-1);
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
        {latest && <> {t('latest_edit', { summary: latest.summary })}</>}
      </p>
      <button type='button' className='text-button' onClick={() => void refreshEdition(true)} disabled={status === 'checking' || status === 'loading' || retryAt > 0}>
        {t('check_for_updates')}
      </button>
      <details>
        <summary>{t('publisher_identity')}</summary>
        <p>{t('ed25519_public_key')}</p>
        <code>{identity.publicKey}</code>
        <p>{t('ipns_address')}</p>
        <code>{identity.ipns}</code>
        <p>{t('the_group_signs_the_index_covering_every')}</p>
      </details>
    </div>
  );
}

export function DeskFeature() {
  const { t } = useTranslation();
  const followed = useFollows().includes('planetary');
  return (
    <section className='home-section desk-feature' aria-labelledby='desk-heading'>
      <h2 id='desk-heading'>Planetary Desk</h2>
      <p>{t('description_planetary')}</p>
      <ul aria-label={t('planetary_desk_articles')}>
        {planetaryTitles.map((title) => (
          <li key={title}>
            <Link to={`/wiki/${pathForTitle(title)}?v=planetary`}>{title.replace(' (dwarf planet)', '')}</Link>
          </li>
        ))}
      </ul>
      {followed ? (
        <Link to='/groups'>{t('manage_your_planetary_desk_subscription')}</Link>
      ) : (
        <button type='button' className='desk-follow' onClick={() => toggleFollow('planetary')}>
          {t('follow_planetary_desk')}
        </button>
      )}
    </section>
  );
}

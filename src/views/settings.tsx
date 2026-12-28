import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AccountButton } from '../components/account-button';
import { AppearanceFields } from '../components/appearance';
import { LanguageSelect } from '../components/language-select';
import { Peers } from '../components/peers';
import { ConnectionSettings } from '../components/providers';
import { useCatalog } from '../lib/catalog';
import { useFollows } from '../lib/follows';

export function SettingsPage() {
  const { t } = useTranslation();
  const catalog = useCatalog();
  const first = useFollows().find((id) => catalog[id]) ?? 'baseline';
  const [watching, setWatching] = useState(false);
  return (
    <div className='page settings-page'>
      <title>{`${t('settings')} – Infinipedia`}</title>
      <h1>{t('settings')}</h1>
      <p className='lede'>{t('settings_stay_here')}</p>

      <h2>{t('reading')}</h2>
      <div className='reading-settings'>
        <AppearanceFields />
        <LanguageSelect labelled />
      </div>
      <p className='setting-row'>
        <span>
          {t('opens_first')} <strong>{catalog[first].name}</strong>
        </span>
        <Link to='/groups'>{t('change')}</Link>
      </p>

      <h2>{t('account')}</h2>
      <p>{t('account_setting')}</p>
      <AccountButton />

      <h2>{t('network')}</h2>
      <p>{t('network_explanation')}</p>
      <ConnectionSettings />
      <details className='provider-settings' onToggle={(event) => setWatching(event.currentTarget.open)}>
        <summary>{t('your_connections')}</summary>
        {watching && <Peers />}
      </details>
    </div>
  );
}

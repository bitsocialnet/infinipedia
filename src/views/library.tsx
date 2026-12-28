import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Watchlist } from '../components/watchlist';
import { useIssues } from '../lib/issue-store';
import { forgetVersion, useLibrary } from '../lib/library';
import { fileRoute } from '../lib/link';

function OpenFile() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  async function open(file: File) {
    setBusy(true);
    setError(false);
    try {
      await navigate(await fileRoute(file));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className='fork-detail library-file'>
      <summary>{t('open_a_file')}</summary>
      <p>{t('open_a_version_or_issue_downloaded_from')}</p>
      <input
        type='file'
        accept='.json,application/json'
        disabled={busy}
        aria-label={t('version_or_issue_file')}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void open(file);
        }}
      />
      {error && <p role='alert'>{t('could_not_open_this_file_choose_an')}</p>}
    </details>
  );
}

export function LibraryPage() {
  const { t } = useTranslation();
  const edits = useLibrary();
  const own = useIssues().entries.find((entry) => entry.mine);
  const [error, setError] = useState('');
  return (
    <div className='page library'>
      <title>{`${t('saved')} – Infinipedia`}</title>
      <h1>{t('saved')}</h1>
      <Watchlist />
      <section>
        <h2>{t('your_edits')}</h2>
        {edits.length === 0 ? (
          <p>{t('no_saved_edits')}</p>
        ) : (
          <ul className='rows'>
            {edits.map((entry) => (
              <li key={entry.id}>
                <Link to={'/v/' + entry.token}>{entry.title}</Link>
                <small>{entry.reason}</small>
                <button
                  type='button'
                  className='text-button'
                  aria-label={t('remove_title', { title: entry.title })}
                  onClick={() => {
                    if (!window.confirm(t('remove_this_edit_from_this_device'))) return;
                    try {
                      forgetVersion(entry.id);
                    } catch {
                      setError(t('could_not_remove_this_link_check_your'));
                    }
                  }}
                >
                  {t('remove')}
                </button>
              </li>
            ))}
          </ul>
        )}
        {error && <p role='alert'>{error}</p>}
        {(own || edits.length > 0) && (
          <p className='more-links'>
            {own && <Link to={'/edition/' + own.issue.token}>{own.issue.index.name}</Link>}
            <Link to='/publish'>{own ? t('prepare_next_issue') : t('publish_a_collection')}</Link>
          </p>
        )}
      </section>
      <OpenFile />
    </div>
  );
}

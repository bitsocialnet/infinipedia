import { useTranslation, Trans } from 'react-i18next';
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
      <summary>{t('open_a_signed_file')}</summary>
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
  const versions = useLibrary();
  const { entries, ready } = useIssues();
  const own = entries.find((entry) => entry.mine);
  const [error, setError] = useState('');
  return (
    <div className='library'>
      <title>{t('library_infinipedia')}</title>
      <h1>{t('library')}</h1>
      <p>{t('versions_youve_created_or_saved_in_this')}</p>
      <OpenFile />
      {ready && (
        <div className='library-edition'>
          <div>
            <h2>{own ? <Link to={'/edition/' + own.issue.token}>{own.issue.index.name}</Link> : t('your_own_edition')}</h2>
            <p>
              {own
                ? t('issue_number', { number: own.issue.index.earlier.length + 1 }) + ' · ' + own.issue.index.principles
                : t('choose_articles_from_your_library_and_give')}
            </p>
          </div>
          <Link className='fork-primary' to='/publish'>
            {own ? t('prepare_next_issue') : t('create_an_edition')}
          </Link>
        </div>
      )}
      {error && <p role='alert'>{error}</p>}
      <Watchlist />
      <h2>{t('saved_versions')}</h2>
      {versions.length === 0 ? (
        <p className='empty-note'>
          <Trans i18nKey='library_empty' components={{ find: <Link to='/' />, write: <strong /> }} />
        </p>
      ) : (
        <ul className='saved-versions'>
          {versions.map((entry) => (
            <li key={entry.id}>
              <Link to={'/v/' + entry.token}>
                <strong>{entry.title}</strong>
                <span>{entry.reason}</span>
                <small>
                  {t('saved_by', {
                    author: entry.author,
                    date: new Date(entry.savedAt).toLocaleDateString(document.documentElement.lang, { month: 'short', day: 'numeric', year: 'numeric' }),
                  })}
                </small>
              </Link>
              <button
                type='button'
                className='text-button'
                aria-label={t('remove_version', { title: entry.title })}
                onClick={() => {
                  if (!window.confirm(t('remove_this_version_from_this_browser_existing'))) return;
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
    </div>
  );
}

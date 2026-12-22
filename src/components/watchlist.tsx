import { useTranslation, Trans } from 'react-i18next';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { pathForTitle } from '../lib/article';
import { watch, unwatch, checkWatched, useWatchlist } from '../lib/watchlist';

const storageError = 'could_not_save_this_change_check_that';

export function WatchButton({ title, revision }: { title: string; revision: number }) {
  const { t } = useTranslation();
  const active = useWatchlist().some((entry) => entry.title === title);
  const [error, setError] = useState('');
  return (
    <span className='watch-button'>
      <button
        className='text-button'
        type='button'
        aria-pressed={active}
        onClick={() => {
          setError('');
          try {
            if (active) unwatch(title);
            else watch(title, revision);
          } catch {
            setError(t(storageError));
          }
        }}
      >
        {active ? t('watching') : t('watch')}
      </button>
      {error ? <span role='alert'>{error}</span> : active && <Link to='/library'>{t('view_list')}</Link>}
    </span>
  );
}

export const changesUrl = (title: string, from: number, to: number) => '/wiki/' + pathForTitle(title) + '/changes?from=' + from + '&to=' + to;

export function MarkReviewed({ title, from, to }: { title: string; from: number; to: number }) {
  const { t } = useTranslation();
  const entry = useWatchlist().find((watch) => watch.title === title);
  const [error, setError] = useState('');
  if (!entry || entry.revision !== from || entry.latest !== to) return null;
  return (
    <>
      <button
        type='button'
        className='text-button'
        onClick={() => {
          try {
            watch(title, to);
          } catch {
            setError(t(storageError));
          }
        }}
      >
        {t('mark_reviewed')}
      </button>
      {error && <span role='alert'>{error}</span>}
    </>
  );
}

export function Watchlist() {
  const { t } = useTranslation();
  const watched = useWatchlist();
  const current = useRef<AbortController | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => () => current.current?.abort(), []);
  const changed = watched.filter((item) => item.latest && item.latest !== item.revision).length;
  async function check() {
    if (current.current) return;
    const controller = new AbortController();
    current.current = controller;
    setBusy(true);
    setError('');
    try {
      await checkWatched(controller.signal);
    } catch {
      if (!controller.signal.aborted) setError(t('the_check_did_not_finish_try_again'));
    } finally {
      current.current = null;
      setBusy(false);
    }
  }
  return (
    <section className='watchlist' aria-label={t('watchlist')}>
      <div>
        <h2>
          {t('watchlist')}
          {changed ? ' · ' + t('watch_changes', { number: changed }) : ''}
        </h2>
        {!!watched.length && (
          <button disabled={busy} type='button' className='text-button' onClick={() => void check()}>
            {busy ? t('checking') : t('check_wikipedia')}
          </button>
        )}
      </div>
      {watched.length ? (
        <>
          <p>{t('checking_sends_just_the_watched_titles_to')}</p>
          <ul aria-live='polite'>
            {watched.map(({ title, revision, checked, latest }) => (
              <li key={title}>
                <div>
                  <Link to={'/wiki/' + pathForTitle(title)}>{title}</Link>
                  <small>
                    {checked
                      ? t('watch_date', { date: new Date(checked).toLocaleString(document.documentElement.lang, { dateStyle: 'medium', timeStyle: 'short' }) }) + ' · '
                      : ''}
                    {!checked ? t('watching_revision', { revision }) : !latest ? t('no_revision_found') : latest === revision ? t('up_to_date') : t('new_revision')}
                  </small>
                </div>
                {latest && latest !== revision && <Link to={changesUrl(title, revision, latest)}>{t('compare_changes')}</Link>}
                <button
                  type='button'
                  aria-label={t('stop_watching', { title })}
                  className='text-button'
                  onClick={() => {
                    try {
                      unwatch(title);
                    } catch {
                      setError(t(storageError));
                    }
                  }}
                >
                  {t('stop_watching_label')}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>
          <Trans i18nKey='watch_hint' components={{ watch: <strong /> }} />
        </p>
      )}
      {error && <p role='alert'>{error}</p>}
    </section>
  );
}

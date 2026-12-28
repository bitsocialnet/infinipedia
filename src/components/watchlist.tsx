import { useTranslation } from 'react-i18next';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { pathForTitle } from '../lib/article';
import { watch, unwatch, checkWatched, useWatchlist } from '../lib/watchlist';

const storageError = 'could_not_save_this_change_check_that';

export function Bookmark({ filled }: { filled?: boolean }) {
  return (
    <svg
      width='20'
      height='20'
      viewBox='0 0 20 20'
      fill={filled ? 'currentColor' : 'none'}
      stroke='currentColor'
      strokeWidth='1.6'
      strokeLinejoin='round'
      aria-hidden='true'
    >
      <path d='M5 2.75h10v14.5l-5-3.75-5 3.75z' />
    </svg>
  );
}

export function SaveButton({ title, revision }: { title: string; revision: number }) {
  const { t } = useTranslation();
  const saved = useWatchlist().some((entry) => entry.title === title);
  const [error, setError] = useState('');
  const label = saved ? t('remove_from_saved') : t('save_article');
  return (
    <>
      <button
        className='save-button'
        type='button'
        aria-pressed={saved}
        aria-label={label}
        title={label}
        onClick={() => {
          setError('');
          try {
            if (saved) unwatch(title);
            else watch(title, revision);
          } catch {
            setError(t(storageError));
          }
        }}
      >
        <Bookmark filled={saved} />
      </button>
      {error && <span role='alert'>{error}</span>}
    </>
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
        {t('mark_as_read')}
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
    <section className='watchlist'>
      <h2>{t('articles')}</h2>
      {watched.length ? (
        <>
          <ul className='rows' aria-live='polite'>
            {watched.map(({ title, revision, checked, latest }) => (
              <li key={title}>
                <Link to={'/wiki/' + pathForTitle(title)}>{title}</Link>
                {latest && latest !== revision ? (
                  <Link to={changesUrl(title, revision, latest)}>{t('see_what_changed')}</Link>
                ) : (
                  checked && <small>{t('no_changes')}</small>
                )}
                <button
                  type='button'
                  aria-label={t('remove_title', { title })}
                  className='text-button'
                  onClick={() => {
                    try {
                      unwatch(title);
                    } catch {
                      setError(t(storageError));
                    }
                  }}
                >
                  {t('remove')}
                </button>
              </li>
            ))}
          </ul>
          <button disabled={busy} type='button' className='text-button' title={t('checking_sends_just_the_watched_titles_to')} onClick={() => void check()}>
            {busy ? t('checking') : t('check_for_changes')}
          </button>
        </>
      ) : (
        <p>{t('no_saved_articles')}</p>
      )}
      {error && <p role='alert'>{error}</p>}
    </section>
  );
}

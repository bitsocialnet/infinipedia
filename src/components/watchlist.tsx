import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { pathForTitle } from '../lib/article';
import { watch, unwatch, checkWatched, useWatchlist } from '../lib/watchlist';

const storageError = 'Could not save this change. Check that your browser allows site storage.';

export function WatchButton({ title, revision }: { title: string; revision: number }) {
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
            setError(storageError);
          }
        }}
      >
        {active ? 'Watching' : 'Watch'}
      </button>
      {error ? <span role='alert'>{error}</span> : active && <Link to='/library'>View list</Link>}
    </span>
  );
}

export const changesUrl = (title: string, from: number, to: number) => '/wiki/' + pathForTitle(title) + '/changes?from=' + from + '&to=' + to;

export function MarkReviewed({ title, from, to }: { title: string; from: number; to: number }) {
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
            setError(storageError);
          }
        }}
      >
        Mark reviewed
      </button>
      {error && <span role='alert'>{error}</span>}
    </>
  );
}

export function Watchlist() {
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
      if (!controller.signal.aborted) setError('The check did not finish. Try again when Wikipedia and local storage are available.');
    } finally {
      current.current = null;
      setBusy(false);
    }
  }
  return (
    <section className='watchlist' aria-label='Watchlist'>
      <div>
        <h2>Watchlist{changed ? ' · ' + changed + ' changed' : ''}</h2>
        {!!watched.length && (
          <button disabled={busy} type='button' className='text-button' onClick={() => void check()}>
            {busy ? 'Checking…' : 'Check Wikipedia'}
          </button>
        )}
      </div>
      {watched.length ? (
        <>
          <p>Checking sends just the watched titles to English Wikipedia. Compare any new revision with the one you last reviewed.</p>
          <ul aria-live='polite'>
            {watched.map(({ title, revision, checked, latest }) => (
              <li key={title}>
                <div>
                  <Link to={'/wiki/' + pathForTitle(title)}>{title}</Link>
                  <small>
                    {checked ? 'Checked ' + new Date(checked).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' }) + ' · ' : ''}
                    {!checked ? 'Watching from revision ' + revision : !latest ? 'No revision found' : latest === revision ? 'Up to date' : 'New revision'}
                  </small>
                </div>
                {latest && latest !== revision && <Link to={changesUrl(title, revision, latest)}>Compare changes</Link>}
                <button
                  type='button'
                  aria-label={'Stop watching ' + title}
                  className='text-button'
                  onClick={() => {
                    try {
                      unwatch(title);
                    } catch {
                      setError(storageError);
                    }
                  }}
                >
                  Stop watching
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>
          Choose <strong>Watch</strong> on an article to check for changes here, even if you haven’t written a version.
        </p>
      )}
      {error && <p role='alert'>{error}</p>}
    </section>
  );
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Watchlist } from '../components/watchlist';
import { useIssues } from '../lib/issue-store';
import { forgetVersion, useLibrary } from '../lib/library';
import { fileRoute } from '../lib/link';

function OpenFile() {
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
      <summary>Open a signed file</summary>
      <p>Open a version or issue downloaded from Infinipedia. Your browser checks the signatures. You decide whether to save or follow.</p>
      <input
        type='file'
        accept='.json,application/json'
        disabled={busy}
        aria-label='Version or issue file'
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void open(file);
        }}
      />
      {error && <p role='alert'>Could not open this file. Choose an Infinipedia version or issue in JSON format.</p>}
    </details>
  );
}

export function LibraryPage() {
  const versions = useLibrary();
  const { entries, ready } = useIssues();
  const own = entries.find((entry) => entry.mine);
  const [error, setError] = useState('');
  return (
    <div className='library'>
      <title>Library – Infinipedia</title>
      <h1>Library</h1>
      <p>Versions you’ve created or saved in this browser. Keep a copy of a link elsewhere to use it on another device.</p>
      <OpenFile />
      {ready && (
        <div className='library-edition'>
          <div>
            <h2>{own ? <Link to={'/edition/' + own.issue.token}>{own.issue.index.name}</Link> : 'Your own edition'}</h2>
            <p>
              {own
                ? 'Issue ' + (own.issue.index.earlier.length + 1) + ' · ' + own.issue.index.principles
                : 'Choose articles from your library and give readers a collection they can follow.'}
            </p>
          </div>
          <Link className='fork-primary' to='/publish'>
            {own ? 'Prepare next issue' : 'Create an edition'}
          </Link>
        </div>
      )}
      {error && <p role='alert'>{error}</p>}
      <Watchlist />
      <h2>Saved versions</h2>
      {versions.length === 0 ? (
        <p className='empty-note'>
          Your library is empty. <Link to='/'>Find an article</Link> and choose <strong>Write a version</strong> to get started.
        </p>
      ) : (
        <ul className='saved-versions'>
          {versions.map((entry) => (
            <li key={entry.id}>
              <Link to={'/v/' + entry.token}>
                <strong>{entry.title}</strong>
                <span>{entry.reason}</span>
                <small>
                  By {entry.author} · Saved {new Date(entry.savedAt).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}
                </small>
              </Link>
              <button
                type='button'
                className='text-button'
                aria-label={'Remove ' + entry.title + ' from library'}
                onClick={() => {
                  if (!window.confirm('Remove this version from this browser? Existing links will still work.')) return;
                  try {
                    forgetVersion(entry.id);
                  } catch {
                    setError('Could not remove this link. Check your browser storage settings.');
                  }
                }}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

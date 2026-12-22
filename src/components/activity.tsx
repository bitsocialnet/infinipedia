import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { recentEdits, talkTopics, fullHistory, wikiPage, wikiDiff, type Edit, type Topic } from '../lib/wiki-history';
import { changesUrl } from './watchlist';
import { formatDate } from './text';
import { wikipediaRevisionUrl } from '../lib/wikipedia';

type Kind = 'recent' | 'topics' | 'year' | 'latest';
type Panel = { kind: 'recent'; edits: Edit[] } | { kind: 'topics'; topics: Topic[] } | { kind: 'loading'; requested: Kind } | { kind: 'info'; message: string };

function tag(edit: Edit) {
  if (edit.tags?.includes('mw-reverted')) return 'Later reverted';
  if (edit.tags?.some((name) => ['mw-undo', 'mw-rollback', 'mw-manual-revert'].includes(name))) return 'Revert';
  return edit.minor ? 'Minor edit' : '';
}

export function Activity({ title, revision }: { title: string; revision: number }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const pinned = params.has('oldid');
  const [panel, setPanel] = useState<Panel>();
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  async function load(kind: Kind) {
    pending.current?.abort();
    if (panel?.kind === kind) {
      setPanel(undefined);
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    const { signal } = controller;
    setPanel({ kind: 'loading', requested: kind });
    try {
      if (kind === 'topics') {
        const topics = await talkTopics(title, signal);
        if (!signal.aborted) setPanel({ kind, topics });
        return;
      }
      const cutoff = new Date();
      cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);
      const edits = await recentEdits(title, signal, kind === 'year' ? cutoff.toISOString().split('.')[0] + 'Z' : undefined);
      if (signal.aborted) return;
      if (kind === 'recent') setPanel({ kind, edits });
      else if (kind === 'latest') {
        if (!edits.length || edits[0].revid === revision)
          setPanel({ kind: 'info', message: edits.length ? 'You are reading the latest revision.' : 'The latest revision is unavailable.' });
        else void navigate(changesUrl(title, revision, edits[0].revid));
      } else if (!edits.length) setPanel({ kind: 'info', message: 'Wikipedia has no revision for this title from a year ago.' });
      else if (edits[0].revid === revision) setPanel({ kind: 'info', message: 'This is already the revision that was current a year ago.' });
      else void navigate(changesUrl(title, edits[0].revid, revision));
    } catch {
      if (!signal.aborted) setPanel({ kind: 'info', message: 'Could not load that history. Try again or open Wikipedia below.' });
    }
  }
  return (
    <section className='activity'>
      <h2>On Wikipedia</h2>
      <div className='version-actions'>
        <button type='button' className='text-button' aria-expanded={panel?.kind === 'recent'} onClick={() => void load('recent')}>
          Recent edits
        </button>
        <button type='button' className='text-button' aria-expanded={panel?.kind === 'topics'} onClick={() => void load('topics')}>
          Talk topics
        </button>
        <button type='button' className='text-button' onClick={() => void load(pinned ? 'latest' : 'year')}>
          {pinned ? 'Compare with latest' : 'Compare with a year ago'}
        </button>
      </div>
      {panel?.kind === 'loading' && <p role='status'>{panel.requested === 'topics' ? 'Reading the Talk page…' : 'Looking up revisions…'}</p>}
      {panel?.kind === 'info' && <p role='status'>{panel.message}</p>}
      {panel?.kind === 'topics' && (
        <>
          <p>{panel.topics.length ? 'Headings from the current Talk page. Some discussions may already be settled.' : 'No discussion headings found.'}</p>
          <ul>
            {panel.topics.map((topic) => (
              <li key={topic.url}>
                <a href={topic.url} rel='noreferrer'>
                  {topic.name}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      {panel?.kind === 'recent' && (
        <>
          <p>{panel.edits.length ? 'Edit summaries from Wikipedia contributors. Even a revert can be routine maintenance.' : 'No recent edits found.'}</p>
          <ol>
            {panel.edits.map((edit) => (
              <li key={edit.revid}>
                <small>
                  <a href={wikipediaRevisionUrl(edit.revid)}>
                    {formatDate(edit.timestamp)} · {edit.revid}
                  </a>
                  {tag(edit) && ' · ' + tag(edit)}
                </small>
                <p>{edit.comment || 'No public edit summary.'}</p>
                {edit.parentid > 0 && (
                  <div className='version-actions'>
                    <Link to={changesUrl(title, edit.parentid, edit.revid)}>Compare text</Link>
                    <a href={wikiDiff(edit.parentid, edit.revid)}>Full Wikipedia diff</a>
                  </div>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
      <p>
        <a href={fullHistory(title)}>All revisions</a> · <a href={wikiPage('Talk:' + title)}>Full Talk page</a>
      </p>
    </section>
  );
}

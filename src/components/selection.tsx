import { Link } from 'react-router-dom';
import type { Article } from '../lib/article';
import type { Selection } from '../lib/issue';
import { useIssues } from '../lib/issue-store';
import { selectionFor } from '../lib/issue-version';
import { useLibrary } from '../lib/library';
import { pathForTitle } from '../lib/article';
import { changesUrl } from './watchlist';

export function SelectionCredit({ selection }: { selection: Selection }) {
  const edit = selection.passage.edits.at(-1)!;
  return (
    <aside className='selection-credit'>
      <strong>{edit.author}</strong> · {edit.reason}{' '}
      <a href={edit.source} rel='ugc noreferrer'>
        Source at {new URL(edit.source).hostname}
      </a>{' '}
      · <Link to={'/v/' + selection.token}>Signed changes</Link>
    </aside>
  );
}

export function SavedForArticle({ article }: { article: Article }) {
  const versions = useLibrary().filter((entry) => entry.title === article.title);
  const { entries } = useIssues();
  const older = entries.flatMap((entry) => {
    const selection = selectionFor(article.title, entry);
    if (!selection || article.versions.some((version) => version.groups.includes(entry.issue.id))) return [];
    return [{ issue: entry.issue, selection }];
  });
  if (!versions.length && !older.length) return null;
  return (
    <aside className='saved-for-article' aria-label='Other saved versions'>
      {older.map(({ issue, selection }) => {
        const { original } = selection.passage;
        if (article.live !== original.live) {
          return (
            <p key={issue.id}>
              <Link to={'/wiki/' + pathForTitle(article.title) + '?v=' + issue.id + (original.live ? '&full=1' : '')}>
                Read {issue.index.name} on the {original.live ? 'full article' : 'pinned excerpt'}
              </Link>
            </p>
          );
        }
        return (
          <p key={issue.id}>
            {issue.index.name} uses a different starting revision. <Link to={'/v/' + selection.token}>Read the saved passage</Link>
            {original.revision !== article.baseline.wikipediaRevision && (
              <>
                {' '}
                · <Link to={changesUrl(article.title, original.revision, article.baseline.wikipediaRevision)}>Compare Wikipedia revisions</Link>
              </>
            )}
          </p>
        );
      })}
      {!!versions.length && (
        <details>
          <summary>Saved in your library ({versions.length})</summary>
          <ul>
            {versions.map((entry) => (
              <li key={entry.id}>
                <Link to={'/v/' + entry.token}>
                  {entry.author} · {entry.reason}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </aside>
  );
}

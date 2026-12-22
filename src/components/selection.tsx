import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { Article } from '../lib/article';
import type { Selection } from '../lib/issue';
import { useIssues } from '../lib/issue-store';
import { selectionFor } from '../lib/issue-version';
import { useLibrary } from '../lib/library';
import { pathForTitle } from '../lib/article';
import { changesUrl } from './watchlist';

export function SelectionCredit({ selection }: { selection: Selection }) {
  const { t } = useTranslation();
  const edit = selection.passage.edits.at(-1)!;
  return (
    <aside className='selection-credit'>
      <strong>{edit.author}</strong> · {edit.reason}{' '}
      <a href={edit.source} rel='ugc noreferrer'>
        {t('source_at', { host: new URL(edit.source).hostname })}
      </a>{' '}
      · <Link to={'/v/' + selection.token}>{t('signed_changes')}</Link>
    </aside>
  );
}

export function SavedForArticle({ article }: { article: Article }) {
  const { t } = useTranslation();
  const versions = useLibrary().filter((entry) => entry.title === article.title);
  const { entries } = useIssues();
  const older = entries.flatMap((entry) => {
    const selection = selectionFor(article.title, entry);
    if (!selection || article.versions.some((version) => version.groups.includes(entry.issue.id))) return [];
    return [{ issue: entry.issue, selection }];
  });
  if (!versions.length && !older.length) return null;
  return (
    <aside className='saved-for-article' aria-label={t('other_saved_versions')}>
      {older.map(({ issue, selection }) => {
        const { original } = selection.passage;
        if (article.live !== original.live) {
          return (
            <p key={issue.id}>
              <Link to={'/wiki/' + pathForTitle(article.title) + '?v=' + issue.id + (original.live ? '&full=1' : '')}>
                {original.live ? t('read_issue_live', { name: issue.index.name }) : t('read_issue_excerpt', { name: issue.index.name })}
              </Link>
            </p>
          );
        }
        const differentRevision = original.revision !== article.baseline.wikipediaRevision;
        return (
          <p key={issue.id}>
            {differentRevision ? t('other_start', { name: issue.index.name }) : t('passage_mismatch', { name: issue.index.name })}{' '}
            <Link to={'/v/' + selection.token}>{t('read_the_saved_passage')}</Link>
            {differentRevision && (
              <>
                {' '}
                · <Link to={changesUrl(article.title, original.revision, article.baseline.wikipediaRevision)}>{t('compare_wikipedia_revisions')}</Link>
              </>
            )}
          </p>
        );
      })}
      {!!versions.length && (
        <details>
          <summary>{t('saved_count', { number: versions.length })}</summary>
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

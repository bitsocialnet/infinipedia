import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { Article } from '../lib/article';
import type { Selection } from '../lib/issue';
import { useCatalog } from '../lib/catalog';
import type { Shelf } from '../lib/issue-version';
import { useLibrary } from '../lib/library';
import { pathForTitle } from '../lib/article';
import { AiNote } from './ai-note';
import { changesUrl } from './watchlist';

export function SelectionCredit({ selection, article }: { selection: Selection; article: Article }) {
  const { t } = useTranslation();
  const { edits, original } = selection.passage;
  const edit = edits.at(-1)!;
  const current = article.baseline.wikipediaRevision;
  return (
    <aside className='selection-credit'>
      <strong>{edit.author}</strong> · {edit.reason}{' '}
      <a href={edit.source} rel='ugc noreferrer'>
        {t('source_at', { host: new URL(edit.source).hostname })}
      </a>{' '}
      · <Link to={'/v/' + selection.token}>{t('signed_changes')}</Link>
      <AiNote ai={edit.ai} />
      {original.revision !== current && (
        <p className='ai-note'>
          {t('written_for_earlier_revision')} <Link to={changesUrl(article.title, original.revision, current)}>{t('compare_wikipedia_revisions')}</Link>
        </p>
      )}
    </aside>
  );
}

export function SavedForArticle({ article, shelves }: { article: Article; shelves: Shelf[] }) {
  const { t } = useTranslation();
  const versions = useLibrary().filter((entry) => entry.title === article.title);
  const groups = useCatalog();
  const older = shelves.flatMap(({ id, selections }) => {
    const selection = selections.find(({ passage }) => passage.original.title === article.title);
    if (!selection || !groups[id] || article.versions.some((version) => version.groups.includes(id))) return [];
    return [{ id, name: groups[id].name, selection }];
  });
  if (!versions.length && !older.length) return null;
  return (
    <aside className='saved-for-article' aria-label={t('other_saved_versions')}>
      {older.map(({ id, name, selection }) => {
        const { original } = selection.passage;
        if (article.live !== original.live) {
          return (
            <p key={id}>
              <Link to={'/wiki/' + pathForTitle(article.title) + '?v=' + id + (original.live ? '&full=1' : '')}>
                {original.live ? t('read_issue_live', { name }) : t('read_issue_excerpt', { name })}
              </Link>
            </p>
          );
        }
        const differentRevision = original.revision !== article.baseline.wikipediaRevision;
        return (
          <p key={id}>
            {differentRevision ? t('other_start', { name }) : t('passage_mismatch', { name })} <Link to={'/v/' + selection.token}>{t('read_the_saved_passage')}</Link>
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

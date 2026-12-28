import { useTranslation, Trans } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { Article } from '../lib/article';
import type { Selection } from '../lib/issue';
import { AiNote } from './ai-note';
import { changesUrl } from './watchlist';

export function SelectionCredit({ selection, article }: { selection: Selection; article: Article }) {
  const { t } = useTranslation();
  const { edits, original } = selection.passage;
  const edit = edits.at(-1)!;
  const current = article.baseline.wikipediaRevision;
  return (
    <aside className='selection-credit'>
      <p>
        <Trans i18nKey='edited_by' components={{ author: <strong /> }} values={{ author: edit.author, reason: edit.reason }} />{' '}
        <a href={edit.source} rel='ugc noreferrer'>
          {t('source_at', { host: new URL(edit.source).hostname })}
        </a>{' '}
        · <Link to={'/v/' + selection.token}>{t('open_this_edit')}</Link>
      </p>
      <AiNote ai={edit.ai} />
      {original.revision !== current && (
        <p className='ai-note'>
          {t('written_for_earlier_revision')} <Link to={changesUrl(article.title, original.revision, current)}>{t('what_changed_on_wikipedia')}</Link>
        </p>
      )}
    </aside>
  );
}

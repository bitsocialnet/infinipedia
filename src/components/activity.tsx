import i18next from 'i18next';
import { useTranslation } from 'react-i18next';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { recentEdits, fullHistory, wikiPage, type Edit } from '../lib/wiki-history';
import { changesUrl } from './watchlist';
import { formatDate } from './text';

function tag(edit: Edit) {
  if (edit.tags?.includes('mw-reverted')) return i18next.t('later_reverted');
  if (edit.tags?.some((name) => ['mw-undo', 'mw-rollback', 'mw-manual-revert'].includes(name))) return i18next.t('revert');
  return edit.minor ? i18next.t('minor_edit') : '';
}

export function Activity({ title, revision }: { title: string; revision: number }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const pinned = params.has('oldid');
  const [edits, setEdits] = useState<Edit[] | 'failed'>();
  const [round, setRound] = useState(0);
  const [message, setMessage] = useState('');
  const pending = useRef<AbortController | null>(null);
  useEffect(() => {
    const leaving = new AbortController();
    recentEdits(title, leaving.signal).then(setEdits, () => {
      if (!leaving.signal.aborted) setEdits('failed');
    });
    return () => {
      leaving.abort();
      pending.current?.abort();
    };
  }, [title, round]);

  // Compares what is being read with last year's text, or an old text with today's.
  async function compare() {
    pending.current?.abort();
    const { signal } = (pending.current = new AbortController());
    setMessage(t('looking_up_revisions'));
    try {
      const cutoff = new Date();
      cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);
      const [other] = await recentEdits(title, signal, pinned ? undefined : cutoff.toISOString().split('.')[0] + 'Z');
      if (signal.aborted) return;
      if (!other) setMessage(t('wikipedia_has_no_revision_for_this_title'));
      else if (other.revid === revision) setMessage(t('nothing_changed_since'));
      else void navigate(pinned ? changesUrl(title, revision, other.revid) : changesUrl(title, other.revid, revision));
    } catch {
      if (!signal.aborted) setMessage(t('could_not_load_that_history_try_again'));
    }
  }

  return (
    <section className='activity'>
      <h2>{t('changes_on_wikipedia')}</h2>
      {!edits && <p role='status'>{t('looking_up_revisions')}</p>}
      {edits === 'failed' && (
        <p role='alert'>
          {t('could_not_load_that_history_try_again')}{' '}
          <button
            type='button'
            className='text-button'
            onClick={() => {
              setEdits(undefined);
              setRound(round + 1);
            }}
          >
            {t('try_again')}
          </button>
        </p>
      )}
      {Array.isArray(edits) && (
        <ol>
          {edits.map((edit) => (
            <li key={edit.revid}>
              <p>
                {edit.parentid > 0 ? (
                  <Link to={changesUrl(title, edit.parentid, edit.revid)}>{formatDate(edit.timestamp)}</Link>
                ) : (
                  <strong>{formatDate(edit.timestamp)}</strong>
                )}
                {tag(edit) && <small>{tag(edit)}</small>}
              </p>
              <p lang={edit.comment ? 'en' : undefined}>{edit.comment || t('no_public_edit_summary')}</p>
            </li>
          ))}
        </ol>
      )}
      <p className='more-links'>
        <button type='button' className='text-button' onClick={() => void compare()}>
          {pinned ? t('compare_with_latest') : t('compare_with_a_year_ago')}
        </button>
        <a href={fullHistory(title)}>{t('full_history_on_wikipedia')}</a>
        <a href={wikiPage('Talk:' + title)}>{t('discussion_on_wikipedia')}</a>
      </p>
      {message && <p role='status'>{message}</p>}
    </section>
  );
}

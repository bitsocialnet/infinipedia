import i18next from 'i18next';
import { useTranslation } from 'react-i18next';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { recentEdits, talkTopics, fullHistory, wikiPage, wikiDiff, type Edit, type Topic } from '../lib/wiki-history';
import { changesUrl } from './watchlist';
import { formatDate } from './text';
import { wikipediaRevisionUrl } from '../lib/wikipedia';

type Kind = 'recent' | 'topics' | 'year' | 'latest';
type Panel = { kind: 'recent'; edits: Edit[] } | { kind: 'topics'; topics: Topic[] } | { kind: 'loading'; requested: Kind } | { kind: 'info'; message: string };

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
          setPanel({ kind: 'info', message: edits.length ? t('you_are_reading_the_latest_revision') : t('the_latest_revision_is_unavailable') });
        else void navigate(changesUrl(title, revision, edits[0].revid));
      } else if (!edits.length) setPanel({ kind: 'info', message: t('wikipedia_has_no_revision_for_this_title') });
      else if (edits[0].revid === revision) setPanel({ kind: 'info', message: t('this_is_already_the_revision_that_was') });
      else void navigate(changesUrl(title, edits[0].revid, revision));
    } catch {
      if (!signal.aborted) setPanel({ kind: 'info', message: t('could_not_load_that_history_try_again') });
    }
  }
  return (
    <section className='activity'>
      <h2>{t('on_wikipedia')}</h2>
      <div className='version-actions'>
        <button type='button' className='text-button' aria-expanded={panel?.kind === 'recent'} onClick={() => void load('recent')}>
          {t('recent_edits')}
        </button>
        <button type='button' className='text-button' aria-expanded={panel?.kind === 'topics'} onClick={() => void load('topics')}>
          {t('talk_topics')}
        </button>
        <button type='button' className='text-button' onClick={() => void load(pinned ? 'latest' : 'year')}>
          {pinned ? t('compare_with_latest') : t('compare_with_a_year_ago')}
        </button>
      </div>
      {panel?.kind === 'loading' && <p role='status'>{panel.requested === 'topics' ? t('reading_the_talk_page') : t('looking_up_revisions')}</p>}
      {panel?.kind === 'info' && <p role='status'>{panel.message}</p>}
      {panel?.kind === 'topics' && (
        <>
          <p>{panel.topics.length ? t('headings_from_the_current_talk_page_some') : t('no_discussion_headings_found')}</p>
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
          <p>{panel.edits.length ? t('edit_summaries_from_wikipedia_contributors_even_a') : t('no_recent_edits_found')}</p>
          <ol>
            {panel.edits.map((edit) => (
              <li key={edit.revid}>
                <small>
                  <a href={wikipediaRevisionUrl(edit.revid)}>
                    {formatDate(edit.timestamp)} · {edit.revid}
                  </a>
                  {tag(edit) && ' · ' + tag(edit)}
                </small>
                <p>{edit.comment || t('no_public_edit_summary')}</p>
                {edit.parentid > 0 && (
                  <div className='version-actions'>
                    <Link to={changesUrl(title, edit.parentid, edit.revid)}>{t('compare_text')}</Link>
                    <a href={wikiDiff(edit.parentid, edit.revid)}>{t('full_wikipedia_diff')}</a>
                  </div>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
      <p>
        <a href={fullHistory(title)}>{t('all_revisions')}</a> · <a href={wikiPage('Talk:' + title)}>{t('full_talk_page')}</a>
      </p>
    </section>
  );
}

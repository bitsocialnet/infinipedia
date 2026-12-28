import { useTranslation, Trans } from 'react-i18next';
import { EditionSources } from './edition-sources';
import { Link } from 'react-router-dom';
import { useState, type CSSProperties } from 'react';
import { useCatalog } from '../lib/catalog';
import type { GroupId } from '../data/groups';
import { compareBlocks } from '../lib/align';
import { type Revision, type Version } from '../lib/article';
import type { Selection } from '../lib/issue';
import { parseBlocks } from '../lib/blocks';
import { shortCid } from '../lib/cid';
import { wikipediaRevisionUrl } from '../lib/wikipedia';
import { DiffBlock, formatDate, pigmentVars, Stripes } from './text';

function Cid({ cid }: { cid: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  return (
    <span className='cid'>
      <code title={cid}>{shortCid(cid)}</code>
      <button
        type='button'
        onClick={() => {
          void navigator.clipboard?.writeText(cid).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
          });
        }}
      >
        {copied ? t('copied') : t('copy_cid')}
      </button>
    </span>
  );
}

function Changes({ before, after, group }: { before: string; after: string; group: GroupId }) {
  const rows = compareBlocks(parseBlocks(before), parseBlocks(after)).filter((row) => row.type === 'changed');
  return (
    <div className='history-changes' style={pigmentVars('baseline', group)}>
      {rows.map((row, index) =>
        row.type === 'changed'
          ? Array.from({ length: Math.max(row.left.length, row.right.length) }, (_, offset) => (
              <DiffBlock key={`${index}-${offset}`} before={row.left[offset]} after={row.right[offset]} />
            ))
          : null,
      )}
    </div>
  );
}

function RevisionEntry({ revision, parent, group, current }: { revision: Revision; parent?: Revision; group: GroupId; current: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <li className='history-entry'>
      <p className='history-summary'>
        {revision.summary}
        {current && <span className='history-current'>{t('current')}</span>}
      </p>
      <p className='history-meta'>
        {revision.wikipediaRevision ? (
          <>
            <a href={wikipediaRevisionUrl(revision.wikipediaRevision)}>{t('wiki_revision', { revision: revision.wikipediaRevision })}</a>
            {revision.createdAt && ' ' + t('revision_date', { date: formatDate(revision.createdAt) })}.
          </>
        ) : group === 'guides' ? (
          <>{t('history_guide', { author: revision.author })}</>
        ) : revision.sources ? (
          <>{t('history_signed', { author: revision.author, date: formatDate(revision.createdAt) })}</>
        ) : null}
      </p>
      {revision.sources && <EditionSources sources={revision.sources} />}
      <Cid cid={revision.cid} />
      {parent && (
        <>
          <button type='button' className='text-button' aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? t('hide_changes') : t('show_changes_from_the_previous_revision')}
          </button>
          {open && <Changes before={parent.body} after={revision.body} group={group} />}
        </>
      )}
    </li>
  );
}

function PassageHistory({ selection: { passage, token }, name }: { selection: Selection; name: string }) {
  const { t } = useTranslation();
  return (
    <section>
      <p>
        {t('selected_version', { group: name })} <Link to={'/v/' + token}>{t('inspect_signatures_and_the_starting_passage')}</Link>
      </p>
      <ol className='history-list'>
        {passage.edits
          .map((edit, i) => (
            <li key={edit.signature} className='history-entry'>
              <p className='history-summary'>
                {edit.author} · {edit.reason}
                {i === passage.edits.length - 1 && <span className='history-current'>{t('current')}</span>}
              </p>
              <p className='history-meta'>
                <a href={edit.source} rel='ugc noreferrer'>
                  {t('source_at', { host: new URL(edit.source).hostname })}
                </a>
              </p>
              <div className='history-changes'>
                <DiffBlock
                  before={{ kind: 'paragraph', text: passage.edits[i - 1]?.wording ?? passage.original.quote }}
                  after={{ kind: 'paragraph', text: edit.wording }}
                />
              </div>
            </li>
          ))
          .reverse()}
      </ol>
      <p>
        <Trans
          i18nKey='based_on_revision'
          components={{ wikiLink: <a href={wikipediaRevisionUrl(passage.original.revision)} /> }}
          values={{ revision: passage.original.revision }}
        />
      </p>
    </section>
  );
}

export function HistoryView({ version, group }: { version: Version; group: GroupId }) {
  const { t } = useTranslation();
  const groups = useCatalog();
  if (version.selections) {
    return (
      <div className='history'>
        <h2 className='history-heading'>{t('signed_passage_history')}</h2>
        {version.selections.map((selection) => (
          <PassageHistory key={selection.cid} selection={selection} name={groups[group].name} />
        ))}
      </div>
    );
  }

  return (
    <div className='history'>
      <div className='history-group' style={{ '--pigment': groups[group].pigment } as CSSProperties}>
        <Stripes ids={[group]} />
        <p>
          {group === 'baseline' ? (
            <>{t('the_baseline_has_one_revision_per_import')}</>
          ) : group === 'guides' ? (
            <>{t('infinipedia_guides_supplies_the_first_paragraph_and')}</>
          ) : (
            <>{t('planetary_desks_signed_index_selects_this_revision')}</>
          )}
        </p>
      </div>

      <h2 className='history-heading'>{t('revisions')}</h2>
      <ol className='history-list'>
        {version.history.map((revision, index) => (
          <RevisionEntry key={revision.cid} revision={revision} parent={version.history[index + 1]} group={group} current={index === 0} />
        ))}
      </ol>
    </div>
  );
}

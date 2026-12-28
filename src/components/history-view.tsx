import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { compareBlocks } from '../lib/align';
import type { Revision, Version } from '../lib/article';
import { parseBlocks } from '../lib/blocks';
import { useViewNames } from '../lib/catalog';
import type { Selection } from '../lib/issue';
import { EditionSources } from './edition-sources';
import { DiffBlock, formatDate } from './text';

function Entry({ revision, before }: { revision: Revision; before: Revision }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const rows = open ? compareBlocks(parseBlocks(before.body), parseBlocks(revision.body)) : [];
  return (
    <li>
      <p>
        <strong>{revision.summary}</strong>
        {revision.createdAt && <small>{formatDate(revision.createdAt)}</small>}
      </p>
      {revision.sources && <EditionSources sources={revision.sources} />}
      <button type='button' className='text-button' aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? t('hide_the_change') : t('show_the_change')}
      </button>
      {open && (
        <div className='history-changes'>
          {rows.flatMap((row, index) =>
            row.type === 'changed'
              ? Array.from({ length: Math.max(row.left.length, row.right.length) }, (_, offset) => (
                  <DiffBlock key={`${index}-${offset}`} before={row.left[offset]} after={row.right[offset]} />
                ))
              : [],
          )}
        </div>
      )}
    </li>
  );
}

function SignedEdits({ selection: { passage, token } }: { selection: Selection }) {
  const { t } = useTranslation();
  return passage.edits
    .map((edit, index) => (
      <li key={edit.signature}>
        <p>
          <strong>{edit.reason}</strong>
          <small>{edit.author}</small>
        </p>
        <div className='history-changes'>
          <DiffBlock
            before={{ kind: 'paragraph', text: passage.edits[index - 1]?.wording ?? passage.original.quote }}
            after={{ kind: 'paragraph', text: edit.wording }}
          />
        </div>
        <Link to={'/v/' + token}>{t('open_this_edit')}</Link>
      </li>
    ))
    .toReversed();
}

export function HistoryView({ version, title }: { version: Version; title: string }) {
  const { t } = useTranslation();
  const { writer } = useViewNames(title);
  return (
    <section className='activity'>
      <h2>{t('changes_by', { name: writer(version) })}</h2>
      <ol>
        {version.selections
          ? version.selections.map((selection) => <SignedEdits key={selection.cid} selection={selection} />)
          : version.history.slice(0, -1).map((revision, index) => <Entry key={revision.cid} revision={revision} before={version.history[index + 1]} />)}
      </ol>
    </section>
  );
}

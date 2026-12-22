import { EditionSources } from './edition-sources';
import { Link } from 'react-router-dom';
import { useState, type CSSProperties } from 'react';
import { useCatalog } from '../lib/catalog';
import type { GroupId } from '../data/groups';
import { compareBlocks } from '../lib/align';
import { pathForTitle, type Article, type Proposal, type Revision, type Version } from '../lib/article';
import { parseBlocks } from '../lib/blocks';
import { shortCid } from '../lib/cid';
import { wikipediaRevisionUrl } from '../lib/wikipedia';
import { DiffBlock, formatDate, pigmentVars, Stripes } from './text';

function Cid({ cid }: { cid: string }) {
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
        {copied ? 'Copied' : 'Copy CID'}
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
  const [open, setOpen] = useState(false);
  return (
    <li className='history-entry'>
      <p className='history-summary'>
        {revision.summary}
        {current && <span className='history-current'>Current</span>}
      </p>
      <p className='history-meta'>
        {revision.wikipediaRevision ? (
          <>
            <a href={wikipediaRevisionUrl(revision.wikipediaRevision)}>Wikipedia revision {revision.wikipediaRevision}</a>
            {revision.createdAt && ` of ${formatDate(revision.createdAt)}`}.
          </>
        ) : group === 'guides' ? (
          <>AI-assisted opening by {revision.author}, distributed with Infinipedia. This revision is unsigned.</>
        ) : revision.sources ? (
          <>
            Published by {revision.author} on {formatDate(revision.createdAt)}. Verified in the group’s signed index.
          </>
        ) : (
          <>
            Written by <span className='author'>{revision.author}</span> on {formatDate(revision.createdAt)}. Demo revision.
          </>
        )}
      </p>
      {revision.sources && <EditionSources sources={revision.sources} />}
      <Cid cid={revision.cid} />
      {parent && (
        <>
          <button type='button' className='text-button' aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Hide changes' : 'Show changes from the previous revision'}
          </button>
          {open && <Changes before={parent.body} after={revision.body} group={group} />}
        </>
      )}
    </li>
  );
}

function ProposalEntry({ proposal, parentBody, title }: { proposal: Proposal; parentBody: string; title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <li className='history-entry'>
      <p className='history-summary'>
        {proposal.summary}
        <span className={`proposal-status proposal-${proposal.status}`}>{proposal.status === 'pending' ? 'Waiting for a moderator' : 'Rejected'}</span>
      </p>
      <p className='history-meta'>
        Proposed by <span className='author'>{proposal.author}</span> on {formatDate(proposal.createdAt)}.
      </p>
      <Cid cid={proposal.cid} />
      <button type='button' className='text-button' aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Hide changes' : 'Show proposed changes'}
      </button>
      {open && <Changes before={parentBody} after={proposal.body} group={proposal.group} />}
      <Link className='fork-action' to={`/wiki/${pathForTitle(title)}/fork/${proposal.cid}`}>
        Start my version from this edit
      </Link>
    </li>
  );
}

export function HistoryView({ article, version, group }: { article: Article; version: Version; group: GroupId }) {
  const groups = useCatalog();
  if (version.selection) {
    const { passage, token } = version.selection;
    return (
      <div className='history'>
        <h2 className='history-heading'>Signed passage history</h2>
        <p>
          {groups[group].name} selected this version. <Link to={'/v/' + token}>Inspect signatures and the starting passage</Link>
        </p>
        <ol className='history-list'>
          {passage.edits
            .map((edit, i) => (
              <li key={edit.signature} className='history-entry'>
                <p className='history-summary'>
                  {edit.author} · {edit.reason}
                  {i === passage.edits.length - 1 && <span className='history-current'>Current</span>}
                </p>
                <p className='history-meta'>
                  <a href={edit.source} rel='ugc noreferrer'>
                    Source at {new URL(edit.source).hostname}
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
          Based on <a href={wikipediaRevisionUrl(passage.original.revision)}>Wikipedia revision {passage.original.revision}</a>.
        </p>
      </div>
    );
  }
  const acceptance = version.acceptances.find((entry) => entry.group === group) ?? version.acceptances[0];
  const proposals = article.proposals.filter((proposal) => proposal.group === group);
  const bodies = new Map(article.versions.flatMap((entry) => entry.history.map((revision) => [revision.cid, revision.body] as const)));

  return (
    <div className='history'>
      <div className='history-group' style={{ '--pigment': groups[group].pigment } as CSSProperties}>
        <Stripes ids={[group]} />
        <p>
          {group === 'baseline' ? (
            <>The baseline has one revision per import. Groups that change this article build their revisions on top of it.</>
          ) : group === 'guides' ? (
            <>Infinipedia Guides supplies the first paragraph and sources. The remainder comes from the Wikipedia revision shown below.</>
          ) : group === 'planetary' ? (
            <>Planetary Desk’s signed index selects this revision. Each change below names its parent, back to the Wikipedia excerpt.</>
          ) : (
            <>
              {groups[group].name} made this revision current on {formatDate(acceptance.acceptedAt)}; moderator <span className='author'>{acceptance.acceptedBy}</span>{' '}
              accepted it
              {acceptance.adoptedFrom ? `, adopting a revision ${groups[acceptance.adoptedFrom].name} wrote` : ''}. Each revision names its parent, so the history below
              can be checked back to the Wikipedia import.
            </>
          )}
        </p>
      </div>

      <h2 className='history-heading'>Revisions</h2>
      <ol className='history-list'>
        {version.history.map((revision, index) => (
          <RevisionEntry key={revision.cid} revision={revision} parent={version.history[index + 1]} group={group} current={index === 0} />
        ))}
      </ol>

      {group !== 'baseline' && group !== 'planetary' && group !== 'guides' && (
        <>
          <h2 className='history-heading'>Edit proposals</h2>
          {proposals.length === 0 ? (
            <p className='history-meta'>Nobody has proposed a change to this group’s version of {article.title}.</p>
          ) : (
            <ol className='history-list'>
              {proposals.map((proposal) => (
                <ProposalEntry key={proposal.cid} proposal={proposal} title={article.title} parentBody={bodies.get(proposal.parentCid) ?? ''} />
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useLoaderData, useLocation, type LoaderFunctionArgs } from 'react-router-dom';
import { PassageEditor } from '../components/passage-editor';
import { BlockText, DiffBlock } from '../components/text';
import { groups } from '../data/groups';
import { loadArticle, pathForTitle, type Version } from '../lib/article';
import { useEdition } from '../lib/edition-store';
import { withEdition } from '../lib/edition-version';
import { useIssues } from '../lib/issue-store';
import { saveVersion, useLibrary } from '../lib/library';
import { limits, readPassage, type Original, type Passage, type SignedEdit } from '../lib/passage';
import { wikipediaRevisionUrl } from '../lib/wikipedia';
import { ShareLink } from '../components/share-link';
import { parseBlocks } from '../lib/blocks';

export async function loadVersion({ params }: LoaderFunctionArgs) {
  try {
    const token = params.token!;
    return { passage: await readPassage(token), token };
  } catch {
    return null;
  }
}

type Confirmation = { version: Version; index: number } | 'checking' | 'unconfirmed' | 'unavailable';

function OriginalPassage({ original, wording }: { original: Original; wording: string }) {
  const { title, revision, live, passage, quote } = original;
  const { edition } = useEdition();
  const [confirmation, setConfirmation] = useState<Confirmation>('checking');
  useEffect(() => {
    let active = true;
    void loadArticle(title, live, live ? revision : undefined)
      .then((result) => {
        if (!active) return;
        if (result.status !== 'ok') return setConfirmation('unavailable');
        const article = withEdition(result.article, edition);
        const lineage =
          article.versions.find((entry) => entry.cid === original.version) ??
          article.versions.find((entry) => entry.history.some((revision) => revision.cid === original.version));
        const ancestor = lineage?.history.find((revision) => revision.cid === original.version);
        const version = lineage && ancestor && lineage.cid !== original.version ? { ...lineage, blocks: parseBlocks(ancestor.body) } : lineage;
        if (
          article.title !== title ||
          article.baseline.wikipediaRevision !== revision ||
          !version ||
          version.blocks[passage]?.kind !== 'paragraph' ||
          version.blocks[passage].text !== quote
        )
          return setConfirmation('unconfirmed');
        setConfirmation({ version, index: passage });
      })
      .catch(() => {
        if (active) setConfirmation('unavailable');
      });
    return () => {
      active = false;
    };
  }, [title, revision, live, passage, quote, original.version, edition]);
  return (
    <section className='origin-check'>
      <h2>Starting passage</h2>
      <blockquote>{quote}</blockquote>
      <p role='status'>
        {typeof confirmation === 'object'
          ? 'Original passage confirmed in ' + groups[confirmation.version.groups[0]].name + '.'
          : confirmation === 'checking'
            ? 'Checking this quote against the original…'
            : confirmation === 'unavailable'
              ? 'Could not confirm the original. This quote comes from the shared link.'
              : 'Could not confirm the original. This link does not match the revision available here.'}
      </p>
      <p>
        Based on <a href={wikipediaRevisionUrl(revision)}>Wikipedia revision {revision}</a> by Wikipedia contributors{live ? '' : ' and Infinipedia’s excerpt'}.{' '}
        <a href='https://creativecommons.org/licenses/by-sa/4.0/'>CC BY-SA 4.0</a>.
      </p>
      {typeof confirmation === 'object' && (
        <details className='fork-detail'>
          <summary>Read in context</summary>
          <div className='passage-text'>
            {confirmation.version.blocks.map((block, i) =>
              i === confirmation.index ? (
                <p className='in-context' key={i}>
                  <ins>{wording}</ins>
                </p>
              ) : (
                <BlockText key={i} block={block} />
              ),
            )}
          </div>
        </details>
      )}
    </section>
  );
}

function Attribution({ edit }: { edit: SignedEdit }) {
  return (
    <>
      <p className='fork-source'>
        <a href={edit.source} rel='ugc noreferrer'>
          Source · {new URL(edit.source).hostname}
        </a>
      </p>
      <details className='fork-detail'>
        <summary>Signed by {edit.author}</summary>
        <p>The signature verifies this edit against the key below. A display name can be chosen by anyone. Check the source before relying on the claim.</p>
        <code>{edit.publicKey}</code>
      </details>
    </>
  );
}

function SharedVersion({ passage, token }: { passage: Passage; token: string }) {
  const { original, edits } = passage;
  const { title } = original;
  const edit = edits.at(-1)!;
  const previous = edits.at(-2);
  const [editing, setEditing] = useState(false);
  const saved = useLibrary().find((item) => item.token === token);
  const own = useIssues().entries.find((entry) => entry.mine);
  const { state } = useLocation();
  const [error, setError] = useState(Boolean(state?.unsaved));
  return (
    <article className='fork-page version-page'>
      <title>{title + ' by ' + edit.author + ' – Infinipedia'}</title>
      <Link className='fork-back' to={'/wiki/' + pathForTitle(title)}>
        Open article
      </Link>
      <h1>{title}</h1>
      <p className='fork-byline'>
        A version by <strong>{edit.author}</strong>
      </p>
      {state?.temporary && <p className='choose-note'>Signed with a temporary key. This link will still work after you close the tab.</p>}
      <p className='fork-wording'>{edit.wording}</p>
      <p className='edit-reason'>{edit.reason}</p>
      <Attribution edit={edit} />
      <div className='version-actions'>
        {edits.length < limits.edits && (
          <button type='button' className='fork-primary' onClick={() => setEditing(true)}>
            Build on this version
          </button>
        )}
        {saved ? (
          <Link to='/library'>Saved in your library</Link>
        ) : (
          <button type='button' className='text-button' onClick={() => void saveVersion(passage, token).catch(() => setError(true))}>
            Save to library
          </button>
        )}
      </div>
      {!saved && error && <p role='alert'>Could not save in this browser. Copy the link to keep your version.</p>}
      <ShareLink file={{ version: token }} />
      {saved && (
        <p className='own-issue'>
          <Link to={'/publish?include=' + saved.id}>{own ? 'Add to your next issue' : 'Start an edition with this version'}</Link>
        </p>
      )}
      <section className='fork-changes'>
        <h2>{previous ? 'Changes from ' + previous.author + '’s version' : 'What changed'}</h2>
        <div className='history-changes'>
          <DiffBlock before={{ kind: 'paragraph', text: previous?.wording ?? original.quote }} after={{ kind: 'paragraph', text: edit.wording }} />
        </div>
      </section>
      {previous && (
        <details className='fork-detail lineage'>
          <summary>Earlier versions ({edits.length - 1})</summary>
          {edits
            .slice(0, -1)
            .reverse()
            .map((earlier) => (
              <section key={earlier.signature}>
                <p className='fork-wording'>{earlier.wording}</p>
                <p>{earlier.reason}</p>
                <Attribution edit={earlier} />
              </section>
            ))}
        </details>
      )}
      <OriginalPassage original={original} wording={edit.wording} />
      {editing && <PassageEditor passage={passage} onClose={() => setEditing(false)} />}
    </article>
  );
}

export function VersionPage() {
  const result = useLoaderData<typeof loadVersion>();
  if (!result)
    return (
      <section className='status'>
        <title>Unverified version – Infinipedia</title>
        <h1>This link could not be verified</h1>
        <p>Check that you received the entire link and use a browser with Ed25519 and gzip support.</p>
        <Link to='/'>Find an article</Link>
      </section>
    );
  return <SharedVersion key={result.token} {...result} />;
}

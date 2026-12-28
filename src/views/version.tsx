import { useTranslation, Trans } from 'react-i18next';
import { useEffect, useState } from 'react';
import { Link, useLoaderData, useLocation, type LoaderFunctionArgs } from 'react-router-dom';
import { AiNote } from '../components/ai-note';
import { Propose } from '../components/propose';
import { PassageEditor } from '../components/passage-editor';
import { BlockText, DiffBlock } from '../components/text';
import { useCatalog } from '../lib/catalog';
import { loadArticle, pathForTitle, sourceVersion, type Version } from '../lib/article';
import { useEdition } from '../lib/edition-store';
import { withEdition } from '../lib/edition-version';
import { useIssues } from '../lib/issue-store';
import { saveVersion, useLibrary } from '../lib/library';
import { limits, readPassage, type Original, type Passage, type SignedEdit } from '../lib/passage';
import { wikipediaRevisionUrl } from '../lib/wikipedia';
import { ShareLink } from '../components/share-link';
import { SignatureDetails } from '../components/signature-details';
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
  const { t } = useTranslation();
  const groups = useCatalog();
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
        const lineage = sourceVersion(article, original.version) ?? article.versions.find((entry) => entry.history.some((revision) => revision.cid === original.version));
        const ancestor = lineage?.history.find((revision) => revision.cid === original.version);
        const version = lineage && ancestor && lineage.cid !== original.version ? { ...lineage, blocks: parseBlocks(ancestor.body) } : lineage;
        if (
          article.title !== title ||
          article.live !== live ||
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
      <h2>{t('starting_passage')}</h2>
      <blockquote>{quote}</blockquote>
      <p role='status'>
        {typeof confirmation === 'object'
          ? t('passage_confirmed', { name: groups[confirmation.version.groups[0]].name })
          : confirmation === 'checking'
            ? t('checking_this_quote_against_the_original')
            : confirmation === 'unavailable'
              ? t('could_not_confirm_the_original_this_quote')
              : t('could_not_confirm_the_original_this_link')}
      </p>
      <p>
        <Trans
          i18nKey='version_credit'
          components={{
            wikiLink: <a href={wikipediaRevisionUrl(revision)} />,
            license: <a href='https://creativecommons.org/licenses/by-sa/4.0/' target='_blank' rel='noreferrer' />,
          }}
          values={{ revision }}
        />{' '}
        {!live && t('this_version_uses_infinipedias_excerpt')}
      </p>
      {typeof confirmation === 'object' && (
        <details className='fork-detail'>
          <summary>{t('read_in_context')}</summary>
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
  const { t } = useTranslation();
  return (
    <>
      <p className='fork-source'>
        <a href={edit.source} rel='ugc noreferrer'>
          {t('source_url', { host: new URL(edit.source).hostname })}
        </a>
      </p>
      <AiNote ai={edit.ai} />
      <SignatureDetails summary={t('signed_by', { author: edit.author })} description={t('the_signature_verifies_this_edit_against_the')} publicKey={edit.publicKey} />
    </>
  );
}

function SharedVersion({ passage, token }: { passage: Passage; token: string }) {
  const { t } = useTranslation();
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
      <title>{t('version_title', { title, author: edit.author })}</title>
      <div>
        <Link className='fork-back' to={'/wiki/' + pathForTitle(title)}>
          {t('open_article')}
        </Link>
        <h1>{title}</h1>
        <p className='fork-byline'>
          <Trans i18nKey='version_by' components={{ author: <strong>{edit.author}</strong> }} />
        </p>
        {state?.temporary && <p className='choose-note'>{t('signed_with_a_temporary_key_this_link')}</p>}
        <p className='fork-wording'>{edit.wording}</p>
        <p className='edit-reason'>{edit.reason}</p>
        <Attribution edit={edit} />
        <section className='fork-changes'>
          <h2>{previous ? t('previous_version', { author: previous.author }) : t('what_changed')}</h2>
          <div className='history-changes'>
            <DiffBlock before={{ kind: 'paragraph', text: previous?.wording ?? original.quote }} after={{ kind: 'paragraph', text: edit.wording }} />
          </div>
        </section>
      </div>
      <div className='version-tools'>
        <div className='version-actions'>
          {edits.length < limits.edits && (
            <button type='button' className='fork-primary' onClick={() => setEditing(true)}>
              {t('build_on_this_version')}
            </button>
          )}
          {saved ? (
            <Link to='/library'>{t('saved_in_your_library')}</Link>
          ) : (
            <button type='button' className='text-button' onClick={() => void saveVersion(passage, token).catch(() => setError(true))}>
              {t('save_to_library')}
            </button>
          )}
        </div>
        {!saved && error && <p role='alert'>{t('could_not_save_in_this_browser_copy')}</p>}
        <ShareLink file={{ version: token }} />
        <Propose passage={passage} token={token} />
        {saved && (
          <p className='own-issue'>
            <Link to={'/publish?include=' + saved.id}>{own ? t('add_to_your_next_issue') : t('start_an_edition_with_this_version')}</Link>
          </p>
        )}
      </div>
      <div>
        {previous && (
          <details className='fork-detail lineage'>
            <summary>{t('earlier_count', { number: edits.length - 1 })}</summary>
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
      </div>
      {editing && <PassageEditor passage={passage} onClose={() => setEditing(false)} />}
    </article>
  );
}

export function VersionPage() {
  const { t } = useTranslation();
  const result = useLoaderData<typeof loadVersion>();
  if (!result)
    return (
      <section className='status'>
        <title>{t('unverified_version_infinipedia')}</title>
        <h1>{t('this_link_could_not_be_verified')}</h1>
        <p>{t('check_that_you_received_the_entire_link')}</p>
        <Link to='/'>{t('find_an_article')}</Link>
      </section>
    );
  return <SharedVersion key={result.token} {...result} />;
}

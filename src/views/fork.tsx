import { localizeError } from '../lib/translations';
import { useTranslation, Trans } from 'react-i18next';
import { useDraftSigner } from '../components/signing-identity';
import { ShareLink } from '../components/share-link';
import { SignatureDetails } from '../components/signature-details';
import { useState, type FormEvent } from 'react';
import { Link, useLoaderData, useNavigate, type LoaderFunctionArgs } from 'react-router-dom';
import { BlockText, DiffBlock } from '../components/text';
import { curatedArticles } from '../data/articles';
import { groups } from '../data/groups';
import { loadArticle, pathForTitle } from '../lib/article';
import { parseBlocks, type Block } from '../lib/blocks';
import { forkLimits, validSource, verifyFork } from '../lib/fork';
import { keyUnavailable, signInBrowser } from '../lib/signing';
import { wikipediaRevisionUrl } from '../lib/wikipedia';

export async function loadFork({ params }: LoaderFunctionArgs) {
  const title = (params.title ?? '').replaceAll('_', ' ');
  const unavailable = { status: 'missing' } as const;
  if (!Object.hasOwn(curatedArticles, title)) return unavailable;
  const result = await loadArticle(title);
  if (result.status !== 'ok') return unavailable;
  const { article } = result;
  const proposal = article.proposals.find((entry) => entry.cid === params.parent);
  if (!proposal) return unavailable;
  const original = article.versions.flatMap((version) => version.history).find((revision) => revision.cid === proposal.parentCid);
  if (!original) return unavailable;
  const originalBlocks = parseBlocks(original.body);
  const blocks = parseBlocks(proposal.body);
  const passage = blocks.findIndex((block, index) => block.kind === 'paragraph' && block.text !== originalBlocks[index]?.text);
  if (passage < 0) return unavailable;
  const history = `/wiki/${pathForTitle(title)}/history?v=${proposal.group}`;
  try {
    const record = params.token ? await verifyFork(params.token, proposal.cid, passage) : null;
    return { status: 'ready', title, proposal, blocks, passage, record, history, baseline: article.baseline } as const;
  } catch {
    return { status: 'invalid', history } as const;
  }
}

type ForkPageData = Extract<Awaited<ReturnType<typeof loadFork>>, { status: 'ready' }>;

function ForkEditor({ data }: { data: ForkPageData }) {
  const { t } = useTranslation();
  const signer = useDraftSigner();
  const { title, proposal, blocks, passage } = data;
  const [wording, setWording] = useState(blocks[passage].text);
  const [author, setAuthor] = useState(signer.account?.name ?? '');
  const [source, setSource] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || signer.blocked) return;
    setError('');
    if (!wording.trim() || !author.trim() || /[\r\n]/.test(wording.trim())) {
      setError(t('enter_a_display_name_and_one_paragraph'));
      return;
    }
    if (!validSource(source.trim())) {
      setError(t('use_an_http_or_https_link_to'));
      return;
    }
    setBusy(true);
    try {
      const useTemporary = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'temporary';
      const token = await signInBrowser(
        { kind: 'proposal', edit: { parent: proposal.cid, passage, wording: wording.trim(), author: author.trim(), source: source.trim() } },
        useTemporary,
        signer.account?.publicKey,
      );
      await navigate(`/wiki/${pathForTitle(title)}/fork/${proposal.cid}/${token}`);
    } catch (cause) {
      setError(cause instanceof Error && cause.message === keyUnavailable ? keyUnavailable : t('this_browser_could_not_sign_the_edit'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className='fork-form' onSubmit={submit}>
      <label htmlFor='wording'>{t('your_wording')}</label>
      <p id='wording-hint'>{t('keep_the_proposed_paragraph_or_edit_it')}</p>
      <textarea
        id='wording'
        aria-describedby='wording-hint'
        value={wording}
        onChange={(event) => setWording(event.target.value)}
        required
        maxLength={forkLimits.wording}
        rows={7}
      />
      <label htmlFor='fork-source'>{t('source_url_label')}</label>
      <input
        id='fork-source'
        type='url'
        placeholder='https://'
        value={source}
        onChange={(event) => setSource(event.target.value)}
        required
        maxLength={forkLimits.source}
      />
      <label htmlFor='fork-author'>{t('display_name')}</label>
      <input id='fork-author' value={author} onChange={(event) => setAuthor(event.target.value)} required maxLength={forkLimits.author} autoComplete='nickname' />
      <p>
        <Trans i18nKey='fork_consent' components={{ license: <a href='https://creativecommons.org/licenses/by-sa/4.0/' target='_blank' rel='noreferrer' /> }} />
      </p>
      {signer.notice}
      {error && <p role='alert'>{localizeError(error)}</p>}
      <button className='fork-primary' type='submit' disabled={signer.blocked || busy}>
        {busy ? t('signing') : t('sign_and_create_link')}
      </button>
      {!signer.account && error === keyUnavailable && (
        <button className='text-button' type='submit' value='temporary'>
          {t('sign_for_this_tab')}
        </button>
      )}
    </form>
  );
}

function SignedFork({ data }: { data: ForkPageData }) {
  const { t } = useTranslation();
  const { record, blocks, passage, baseline } = data;
  if (!record) return null;
  const edited: Block = { kind: 'paragraph', text: record.wording };
  const parent = blocks[passage];
  return (
    <>
      <p className='fork-wording'>{edited.text}</p>
      <p className='fork-source'>
        {t('source')}{' '}
        <a href={record.source} rel='ugc noreferrer'>
          {record.source}
        </a>
      </p>
      <SignatureDetails
        summary={t('verified_signature', { author: record.author })}
        description={t('this_browser_verified_the_edit_and_display')}
        publicKey={record.publicKey}
      />
      <section className='fork-changes'>
        <h2>{t('changes_from_the_proposal')}</h2>
        {parent.text === edited.text ? (
          <p>{t('adopted_the_proposed_wording_and_added_a')}</p>
        ) : (
          <div className='history-changes'>
            <DiffBlock before={parent} after={edited} />
          </div>
        )}
      </section>
      <details className='fork-detail fork-full'>
        <summary>{t('read_the_full_version')}</summary>
        <div className='passage-text'>
          {blocks.map((block, index) => (
            <BlockText key={index} block={index === passage ? edited : block} />
          ))}
        </div>
      </details>
      <ShareLink />
      <p className='attribution'>
        <Trans
          i18nKey='fork_origin'
          components={{ wikiLink: <a href={wikipediaRevisionUrl(baseline.wikipediaRevision)} /> }}
          values={{ revision: baseline.wikipediaRevision }}
        />
      </p>
    </>
  );
}

export function ForkPage() {
  const { t } = useTranslation();
  const data = useLoaderData<typeof loadFork>();
  if (data.status !== 'ready') {
    const invalid = data.status === 'invalid';
    return (
      <section className='status'>
        <title>{t('fork_unavailable_infinipedia')}</title>
        <h1>{invalid ? t('this_edit_could_not_be_verified') : t('original_proposal_unavailable')}</h1>
        <p>{invalid ? t('ask_the_sender_for_the_complete_link') : t('this_link_refers_to_a_proposal_outside')}</p>
        <Link to={invalid ? data.history : '/'}>{invalid ? t('back_to_proposal_history') : t('back_to_infinipedia')}</Link>
      </section>
    );
  }
  const { title, proposal, record } = data;
  return (
    <article className='fork-page'>
      <title>{`${title} – ${record ? t('signed_version') : t('start_a_version')} – Infinipedia`}</title>
      <Link className='fork-back' to={data.history}>
        {t('revision_history_title', { title })}
      </Link>
      <h1>{record ? title : t('start_version', { title })}</h1>
      {record && (
        <p className='fork-byline'>
          <Trans i18nKey='version_by' components={{ author: <strong>{record.author}</strong> }} />
        </p>
      )}
      <p className='fork-origin'>{t('fork_proposal', { author: proposal.author, group: groups[proposal.group].name, summary: proposal.summary })}</p>
      {record ? <SignedFork data={data} /> : <ForkEditor key={proposal.cid} data={data} />}
    </article>
  );
}

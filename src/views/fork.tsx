import { useRef, useState, type FormEvent } from 'react';
import { Link, useLoaderData, useNavigate, type LoaderFunctionArgs } from 'react-router-dom';
import { BlockText, DiffBlock } from '../components/text';
import { curatedArticles } from '../data/articles';
import { groups } from '../data/groups';
import { loadArticle, pathForTitle } from '../lib/article';
import { parseBlocks, type Block } from '../lib/blocks';
import { forkLimits, signFork, validSource, verifyFork } from '../lib/fork';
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
  const { title, proposal, blocks, passage } = data;
  const [wording, setWording] = useState(blocks[passage].text);
  const [author, setAuthor] = useState('');
  const [source, setSource] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!wording.trim() || !author.trim() || /[\r\n]/.test(wording.trim())) {
      setError('Enter a display name and one paragraph of wording.');
      return;
    }
    if (!validSource(source.trim())) {
      setError('Use an http or https link to a source, without login details.');
      return;
    }
    setBusy(true);
    try {
      const token = await signFork({ parent: proposal.cid, passage, wording: wording.trim(), author: author.trim(), source: source.trim() });
      await navigate(`/wiki/${pathForTitle(title)}/fork/${proposal.cid}/${token}`);
    } catch {
      setError('This browser could not sign the edit. Allow site storage and open Infinipedia over HTTPS or localhost, then try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className='fork-form' onSubmit={submit}>
      <label htmlFor='wording'>Your wording</label>
      <p id='wording-hint'>Keep the proposed paragraph or edit it. The rest of the article carries over.</p>
      <textarea
        id='wording'
        aria-describedby='wording-hint'
        value={wording}
        onChange={(event) => setWording(event.target.value)}
        required
        maxLength={forkLimits.wording}
        rows={7}
      />
      <label htmlFor='fork-source'>Source URL</label>
      <input
        id='fork-source'
        type='url'
        placeholder='https://'
        value={source}
        onChange={(event) => setSource(event.target.value)}
        required
        maxLength={forkLimits.source}
      />
      <label htmlFor='fork-author'>Display name</label>
      <input id='fork-author' value={author} onChange={(event) => setAuthor(event.target.value)} required maxLength={forkLimits.author} autoComplete='nickname' />
      <p>
        Your signing key stays in this browser. Anyone with the link can read this edit, your display name and your source. Your wording is shared under{' '}
        <a href='https://creativecommons.org/licenses/by-sa/4.0/'>CC BY-SA 4.0</a>.
      </p>
      {error && <p role='alert'>{error}</p>}
      <button className='fork-primary' type='submit' disabled={busy}>
        {busy ? 'Signing…' : 'Sign and create link'}
      </button>
    </form>
  );
}

function ShareLink() {
  const [message, setMessage] = useState('');
  const field = useRef<HTMLInputElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setMessage('Link copied.');
    } catch {
      field.current?.focus();
      field.current?.select();
      setMessage('Copy the selected link.');
    }
  }

  return (
    <div className='fork-share'>
      <label htmlFor='share-link'>Share this version</label>
      <div className='search-field'>
        <input ref={field} id='share-link' value={window.location.href} readOnly onFocus={(event) => event.target.select()} />
        <button type='button' onClick={copy}>
          Copy link
        </button>
      </div>
      <span role='status'>{message}</span>
    </div>
  );
}

function SignedFork({ data }: { data: ForkPageData }) {
  const { record, blocks, passage, baseline } = data;
  if (!record) return null;
  const edited: Block = { kind: 'paragraph', text: record.wording };
  const parent = blocks[passage];
  return (
    <>
      <p className='fork-wording'>{edited.text}</p>
      <p className='fork-source'>
        Source ·{' '}
        <a href={record.source} rel='ugc noreferrer'>
          {record.source}
        </a>
      </p>
      <details className='fork-detail'>
        <summary>Verified signature · {record.author}</summary>
        <p>This browser verified the edit and display name against this Ed25519 public key.</p>
        <code>{record.publicKey}</code>
      </details>
      <section className='fork-changes'>
        <h2>Changes from the proposal</h2>
        {parent.text === edited.text ? (
          <p>Adopted the proposed wording and added a source.</p>
        ) : (
          <div className='history-changes'>
            <DiffBlock before={parent} after={edited} />
          </div>
        )}
      </section>
      <details className='fork-detail fork-full'>
        <summary>Read the full version</summary>
        <div className='passage-text'>
          {blocks.map((block, index) => (
            <BlockText key={index} block={index === passage ? edited : block} />
          ))}
        </div>
      </details>
      <ShareLink />
      <p className='attribution'>
        Based on the demo excerpt of <a href={wikipediaRevisionUrl(baseline.wikipediaRevision)}>Wikipedia revision {baseline.wikipediaRevision}</a> and its editorial
        revisions. Text is shared under CC BY-SA 4.0.
      </p>
    </>
  );
}

export function ForkPage() {
  const data = useLoaderData<typeof loadFork>();
  if (data.status !== 'ready') {
    const invalid = data.status === 'invalid';
    return (
      <section className='status'>
        <title>Fork unavailable – Infinipedia</title>
        <h1>{invalid ? 'This edit could not be verified' : 'Original proposal unavailable'}</h1>
        <p>
          {invalid
            ? 'Ask the sender for the complete link or return to the proposal to start a new version.'
            : 'This link refers to a proposal outside the current demo.'}
        </p>
        <Link to={invalid ? data.history : '/'}>{invalid ? 'Back to proposal history' : 'Back to Infinipedia'}</Link>
      </section>
    );
  }
  const { title, proposal, record } = data;
  return (
    <article className='fork-page'>
      <title>{`${title} – ${record ? 'Signed version' : 'Start a version'} – Infinipedia`}</title>
      <Link className='fork-back' to={data.history}>
        {title} revision history
      </Link>
      <h1>{record ? title : `Start your version of ${title}`}</h1>
      {record && (
        <p className='fork-byline'>
          A version by <strong>{record.author}</strong>
        </p>
      )}
      <p className='fork-origin'>
        Based on {proposal.author}’s proposal for {groups[proposal.group].name}, “{proposal.summary}”.
      </p>
      {record ? <SignedFork data={data} /> : <ForkEditor key={proposal.cid} data={data} />}
    </article>
  );
}

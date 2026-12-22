import { useDraftSigner } from '../components/signing-identity';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { type Issue, type Selection, issueLimits, readIssue, validFeed } from '../lib/issue';
import { keepIssue, useIssues } from '../lib/issue-store';
import { useLibrary, type SavedVersion } from '../lib/library';
import { readPassage } from '../lib/passage';
import { keyUnavailable, signInBrowser } from '../lib/signing';
import { cidOf, shortCid } from '../lib/cid';

function Editor({ previous, options, start }: { previous?: Issue; options: Selection[]; start?: string }) {
  const signer = useDraftSigner();
  const navigate = useNavigate();
  const [picked, setPicked] = useState(() => {
    const selected = new Map<string, string>();
    for (const entry of previous?.selections ?? []) selected.set(entry.passage.original.title, entry.token);
    const first = options.find((option) => option.cid === start);
    if (first) selected.set(first.passage.original.title, first.token);
    return selected;
  });
  const [name, setName] = useState(previous?.index.name ?? '');
  const [principles, setPrinciples] = useState(previous?.index.principles ?? '');
  const [feed, setFeed] = useState(previous?.index.feed ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const issueNumber = (previous?.index.earlier.length ?? -1) + 2;
  const headline = previous ? 'Prepare issue ' + issueNumber : 'Create an edition';
  function pick(title: string, token: string) {
    const next = new Map(picked);
    if (next.get(title) === token) next.delete(title);
    else next.set(title, token);
    setPicked(next);
  }
  const draft = { name: name.trim(), principles: principles.trim().replace(/\s+/g, ' '), feed: feed.trim(), versions: [...picked.values()] };
  const standalone = !previous && !draft.feed;
  const changed =
    !previous ||
    draft.name !== previous.index.name ||
    draft.principles !== previous.index.principles ||
    draft.feed !== previous.index.feed ||
    JSON.stringify(draft.versions) !== JSON.stringify(previous.index.versions);
  async function sign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || signer.blocked) return;
    const temporary = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'temporary';
    setBusy(true);
    setError('');
    try {
      if (draft.feed && !validFeed(draft.feed)) throw new Error('Use the raw GitHub link to a public JSON file. You can also leave this blank.');
      const token = await signInBrowser({ kind: 'issue', prior: previous?.token, draft }, temporary, signer.account?.publicKey);
      const issue = await readIssue(token);
      if (!temporary) await keepIssue(issue, !signer.account);
      await navigate('/edition/' + token, { state: { temporary } });
    } catch (cause) {
      setError(cause instanceof Error && cause.constructor === Error ? cause.message : 'Could not save the issue in this browser. Check site storage and try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className='publishing'>
      <title>{headline + ' – Infinipedia'}</title>
      <Link to='/library'>Library</Link>
      <h1>{headline}</h1>
      <p className='publisher-intro'>Give readers a set of versions they can follow. Each writer keeps their byline, sources and signed history.</p>
      <form onSubmit={sign}>
        <fieldset disabled={busy} className='pub-main'>
          <legend>Editorial identity</legend>
          <label htmlFor='edition-name'>Edition name</label>
          <input required id='edition-name' value={name} onChange={(e) => setName(e.target.value)} placeholder='e.g. The Field Notebook' maxLength={issueLimits.name} />
          <label htmlFor='edition-principles'>What guides your choices?</label>
          <textarea
            id='edition-principles'
            rows={3}
            required
            value={principles}
            onChange={(e) => setPrinciples(e.target.value)}
            placeholder='What can readers expect from your edition?'
            maxLength={issueLimits.principles}
          />
          <p>One edition per browser signing key. Use this browser to sign future issues. Keep your links, since clearing site data can remove your key.</p>
          <details open={!!previous?.index.feed}>
            <summary>Automatic updates (optional)</summary>
            <p>
              Share by link alone or give followers a public file to check. You can download the signed file after creating this issue and host it in your own GitHub
              repository. Nothing is uploaded here.
            </p>
            <label htmlFor='update-address'>Update address</label>
            <input
              id='update-address'
              type='url'
              maxLength={issueLimits.feed}
              value={feed}
              onChange={(e) => setFeed(e.target.value)}
              placeholder='https://raw.githubusercontent.com/…'
            />
            <p>Use the same file for each release. Example address</p>
            <code>https://raw.githubusercontent.com/owner/repo/main/infinipedia.json</code>
            {previous && previous.index.feed !== draft.feed && <p>Changing the address requires sending readers a new issue link.</p>}
          </details>
        </fieldset>
        <fieldset className='pub-pick' disabled={busy}>
          <legend>Choose from your library</legend>
          <p>Select one version per article, up to {issueLimits.articles}. Choosing another version replaces the previous selection for that title.</p>
          {options.map(({ passage, token, cid }) => {
            const edit = passage.edits.at(-1)!;
            const { title } = passage.original;
            return (
              <div className='pub-option' key={cid}>
                <label>
                  <input type='checkbox' checked={picked.get(title) === token} onChange={() => pick(title, token)} />
                  <span>
                    <strong>{title}</strong> · {edit.author}
                    <small>{edit.reason}</small>
                  </span>
                </label>
                <details>
                  <summary>Review passage</summary>
                  <p>{edit.wording}</p>
                  <a href={edit.source} target='_blank' rel='ugc noreferrer'>
                    Source at {new URL(edit.source).hostname}
                  </a>{' '}
                  ·{' '}
                  <Link target='_blank' rel='noreferrer' to={'/v/' + token}>
                    All changes
                  </Link>
                </details>
              </div>
            );
          })}
        </fieldset>
        <div className='pub-final'>
          <h2>
            Issue {issueNumber} · {picked.size} {picked.size === 1 ? 'article' : 'articles'}
          </h2>
          {previous && (
            <p>
              Continues{' '}
              <Link to={'/edition/' + previous.token}>
                {previous.index.name} · {shortCid(previous.cid)}
              </Link>
            </p>
          )}
          <p>
            Anyone with the link can read the selected versions and their history under{' '}
            <a target='_blank' rel='noreferrer' href='https://creativecommons.org/licenses/by-sa/4.0/'>
              CC BY-SA 4.0
            </a>
            . Only the items you choose go in the link.
          </p>
          {signer.notice}
          {!changed && <p>Change your selection or statement to sign another issue.</p>}
          {!!error && (
            <p role='alert'>
              {error === keyUnavailable
                ? standalone
                  ? 'Could not use a saved key. Retry or sign a one-off issue. Keep the link or file. You cannot publish updates to a one-off issue.'
                  : 'Updates require a saved signing key. Retry with site storage enabled in the same browser.'
                : error}
            </p>
          )}
          <div className='version-actions'>
            <button className='fork-primary' disabled={signer.blocked || !changed || busy || !picked.size} type='submit'>
              {busy ? 'Signing…' : 'Sign and create issue'}
            </button>
            {!signer.account && error === keyUnavailable && standalone && (
              <button className='text-button' type='submit' value='temporary' disabled={busy}>
                Sign a one-off issue
              </button>
            )}
            <Link to='/library'>Cancel</Link>
          </div>
        </div>
      </form>
    </div>
  );
}

// Show the actual verified text before signing a selection, even if local display metadata has changed.
function Options({ saved, previous }: { saved: SavedVersion[]; previous?: Issue }) {
  const [params] = useSearchParams();
  const [options, setOptions] = useState<Selection[]>();
  const [broken, setBroken] = useState(0);
  useEffect(() => {
    let active = true;
    async function verify() {
      const items = new Map<string, Selection>();
      let invalid = 0;
      for (const item of saved) {
        try {
          const passage = await readPassage(item.token);
          if ((await cidOf(passage.edits.at(-1)!)) !== item.id) throw new Error('Unverified saved item');
          items.set(item.id, { cid: item.id, token: item.token, passage });
        } catch {
          invalid++;
        }
        if (!active) return;
      }
      for (const prior of previous?.selections ?? []) items.set(prior.cid, prior);
      if (active) {
        setOptions([...items.values()]);
        setBroken(invalid);
      }
    }
    void verify();
    return () => {
      active = false;
    };
  }, [saved, previous]);
  if (!options)
    return (
      <p className='status' role='status'>
        Checking your saved versions…
      </p>
    );
  return (
    <>
      {!!broken && (
        <p role='alert'>
          Skipped {broken} saved {broken === 1 ? 'link' : 'links'} that could not be verified.
        </p>
      )}
      {options.length ? (
        <Editor previous={previous} options={options} start={params.get('include') ?? undefined} />
      ) : (
        <div className='publishing'>
          <h1>Create an edition</h1>
          <p className='publisher-intro'>
            Start with one passage. Write your version of an article or save a writer’s signed link to your library. Then come back here to select the articles your
            readers will see.
          </p>
          <Link to='/discover'>Explore questions</Link> · <Link to='/'>Find an article</Link>
        </div>
      )}
    </>
  );
}

export function PublishPage() {
  const saved = useLibrary();
  const { entries, ready, error } = useIssues();
  if (!ready) return <p className='status'>Checking your edition…</p>;
  if (error)
    return (
      <p className='status' role='alert'>
        {error}
      </p>
    );
  const previous = entries.find((entry) => entry.mine)?.issue;
  return <Options saved={saved} previous={previous} key={previous?.cid} />;
}

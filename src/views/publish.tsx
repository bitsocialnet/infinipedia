import { localizeError } from '../lib/translations';
import { useTranslation, Trans } from 'react-i18next';
import { useDraftSigner } from '../components/signing-identity';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { type Issue, type Selection, issueLimits, readIssue, validFeed } from '../lib/issue';
import { keepIssue, useIssues } from '../lib/issue-store';
import { useLibrary, type SavedVersion } from '../lib/library';
import { readPassage } from '../lib/passage';
import { keyUnavailable, signInBrowser } from '../lib/signing';
import { cidOf, shortCid } from '../lib/cid';

function Editor({ previous, options, start, restart }: { previous?: Issue; options: Selection[]; start?: string; restart?: () => void }) {
  const { t } = useTranslation();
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
  const headline = previous ? t('prepare_issue', { number: issueNumber }) : t('create_an_edition');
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
    if (busy || signer.blocked || restart) return;
    const temporary = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'temporary';
    setBusy(true);
    setError('');
    try {
      if (draft.feed && !validFeed(draft.feed)) throw new Error(t('use_the_raw_github_link_to_a'));
      const token = await signInBrowser({ kind: 'issue', prior: previous?.token, draft }, temporary, signer.account?.publicKey);
      const issue = await readIssue(token);
      if (!temporary) await keepIssue(issue, !signer.account);
      await navigate('/edition/' + token, { state: { temporary } });
    } catch (cause) {
      setError(cause instanceof Error && cause.constructor === Error ? cause.message : t('could_not_save_the_issue_in_this'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className='publishing'>
      <title>{headline + ' – Infinipedia'}</title>
      <Link to='/library'>{t('library')}</Link>
      <h1>{headline}</h1>
      <p className='publisher-intro'>{t('give_readers_a_set_of_versions_they')}</p>
      <form onSubmit={sign}>
        <fieldset disabled={busy} className='pub-main'>
          <legend>{t('editorial_identity')}</legend>
          <label htmlFor='edition-name'>{t('edition_name')}</label>
          <input
            required
            id='edition-name'
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('e_g_the_field_notebook')}
            maxLength={issueLimits.name}
          />
          <label htmlFor='edition-principles'>{t('what_guides_your_choices')}</label>
          <textarea
            id='edition-principles'
            rows={3}
            required
            value={principles}
            onChange={(e) => setPrinciples(e.target.value)}
            placeholder={t('what_can_readers_expect_from_your_edition')}
            maxLength={issueLimits.principles}
          />
          <p>{t('one_edition_per_browser_signing_key_use')}</p>
          <details open={!!previous?.index.feed}>
            <summary>{t('automatic_updates_optional')}</summary>
            <p>{t('share_by_link_alone_or_give_followers')}</p>
            <label htmlFor='update-address'>{t('update_address')}</label>
            <input
              id='update-address'
              type='url'
              maxLength={issueLimits.feed}
              value={feed}
              onChange={(e) => setFeed(e.target.value)}
              placeholder='https://raw.githubusercontent.com/…'
            />
            <p>{t('use_the_same_file_for_each_release')}</p>
            <code>https://raw.githubusercontent.com/owner/repo/main/infinipedia.json</code>
            {previous && previous.index.feed !== draft.feed && <p>{t('changing_the_address_requires_sending_readers_a')}</p>}
          </details>
        </fieldset>
        <fieldset className='pub-pick' disabled={busy}>
          <legend>{t('choose_from_your_library')}</legend>
          <p>{t('select_versions', { limit: issueLimits.articles })}</p>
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
                  <summary>{t('review_passage')}</summary>
                  <p>{edit.wording}</p>
                  <a href={edit.source} target='_blank' rel='ugc noreferrer'>
                    {t('source_at', { host: new URL(edit.source).hostname })}
                  </a>{' '}
                  ·{' '}
                  <Link target='_blank' rel='noreferrer' to={'/v/' + token}>
                    {t('all_changes')}
                  </Link>
                </details>
              </div>
            );
          })}
        </fieldset>
        <div className='pub-final'>
          <h2>
            {t('issue_number', { number: issueNumber })} · {picked.size === 1 ? t('1_article') : t('article_number', { number: picked.size })}
          </h2>
          {previous && (
            <p>
              {t('continues')}{' '}
              <Link to={'/edition/' + previous.token}>
                {previous.index.name} · {shortCid(previous.cid)}
              </Link>
            </p>
          )}
          <p>
            <Trans i18nKey='publish_license' components={{ license: <a href='https://creativecommons.org/licenses/by-sa/4.0/' target='_blank' rel='noreferrer' /> }} />
          </p>
          {restart ? (
            <p role='alert'>
              {t('edition_draft_changed')}{' '}
              <button type='button' className='text-button' onClick={restart} disabled={busy}>
                {t('discard_draft_reload')}
              </button>
            </p>
          ) : (
            signer.notice
          )}
          {!changed && <p>{t('change_your_selection_or_statement_to_sign')}</p>}
          {!!error && (
            <p role='alert'>
              {error === keyUnavailable ? (standalone ? t('could_not_use_a_saved_key_retry') : t('updates_require_a_saved_signing_key_retry')) : localizeError(error)}
            </p>
          )}
          <div className='version-actions'>
            <button className='fork-primary' disabled={!!restart || signer.blocked || !changed || busy || !picked.size} type='submit'>
              {busy ? t('signing') : t('sign_and_create_issue')}
            </button>
            {!restart && !signer.account && error === keyUnavailable && standalone && (
              <button className='text-button' type='submit' value='temporary' disabled={busy}>
                {t('sign_a_one_off_issue')}
              </button>
            )}
            <Link to='/library'>{t('cancel')}</Link>
          </div>
        </div>
      </form>
    </div>
  );
}

// Show the actual verified text before signing a selection, even if local display metadata has changed.
function Options({ saved, previous }: { saved: SavedVersion[]; previous?: Issue }) {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const [review, setReview] = useState<{ previous?: Issue; options: Selection[]; broken: number }>();
  // A draft owns the exact passages and history its writer reviewed. Library
  // removals or an account change in a second tab must not replace them.
  const editing = !!review?.options.length;
  useEffect(() => {
    if (editing) return;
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
      if (active) setReview({ previous, options: [...items.values()], broken: invalid });
    }
    void verify();
    return () => {
      active = false;
    };
  }, [saved, previous, editing]);
  if (!review)
    return (
      <p className='status' role='status'>
        {t('checking_your_saved_versions')}
      </p>
    );
  const { options, broken } = review;
  return (
    <>
      {!!broken && <p role='alert'>{broken === 1 ? t('skipped_a_saved_link_that_could_not') : t('unverified_links', { number: broken })}</p>}
      {options.length ? (
        <Editor
          previous={review.previous}
          options={options}
          start={params.get('include') ?? undefined}
          restart={review.previous?.cid !== previous?.cid ? () => setReview(undefined) : undefined}
        />
      ) : (
        <div className='publishing'>
          <h1>{t('create_an_edition')}</h1>
          <p className='publisher-intro'>{t('start_with_one_passage_write_your_version')}</p>
          <Link to='/discover'>{t('explore_questions')}</Link> · <Link to='/'>{t('find_an_article')}</Link>
        </div>
      )}
    </>
  );
}

export function PublishPage() {
  const { t } = useTranslation();
  const saved = useLibrary();
  const { entries, ready, error } = useIssues();
  if (!ready) return <p className='status'>{t('checking_your_edition')}</p>;
  if (error)
    return (
      <p className='status' role='alert'>
        {localizeError(error)}
      </p>
    );
  const previous = entries.find((entry) => entry.mine)?.issue;
  return <Options saved={saved} previous={previous} />;
}

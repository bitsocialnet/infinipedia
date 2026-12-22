import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { keyUnavailable, signInBrowser } from '../lib/signing';
import { saveVersion } from '../lib/library';
import { limits, readPassage, type Passage } from '../lib/passage';
import { DiffBlock } from './text';

export function PassageEditor({ passage, onClose }: { passage: Passage; onClose: () => void }) {
  const { original, edits } = passage;
  const before = edits.at(-1)?.wording ?? original.quote;
  const [wording, setWording] = useState(before);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const current = dialog.current!;
    current.showModal();
    return () => current.close();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) ?? '').trim();
    const draft = { wording: wording.trim(), reason: field('reason'), author: field('author'), source: field('source') };
    const temporary = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'temporary';
    setError('');
    setBusy(true);
    try {
      const token = await signInBrowser({ kind: 'passage', passage, change: draft }, temporary);
      const verified = await readPassage(token);
      let unsaved = false;
      try {
        await saveVersion(verified, token);
      } catch {
        unsaved = true;
      }
      await navigate('/v/' + token, { state: { unsaved, temporary } });
    } catch (cause) {
      setError(
        cause instanceof Error && cause.constructor === Error
          ? cause.message
          : 'Could not sign this version. Check that this browser allows site storage and uses HTTPS or localhost.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className='edit-sheet'
      aria-labelledby='edit-title'
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className='sheet-heading'>
        <h2 id='edit-title'>Your version of {original.title}</h2>
        <button disabled={busy} type='button' className='text-button' onClick={onClose}>
          Cancel
        </button>
      </div>
      <div className='editor-layout'>
        <form className='fork-form' onSubmit={submit}>
          <label htmlFor='new-wording'>Your wording</label>
          <textarea autoFocus required id='new-wording' maxLength={limits.wording} rows={5} value={wording} onChange={(event) => setWording(event.target.value)} />
          <label htmlFor='new-reason'>Why change it?</label>
          <input required type='text' id='new-reason' name='reason' maxLength={limits.reason} placeholder='Explain what the source adds or corrects' />
          <label htmlFor='new-source'>Source URL</label>
          <input required type='url' id='new-source' name='source' maxLength={limits.source} placeholder='https://' />
          <label htmlFor='new-author'>Display name</label>
          <input required type='text' id='new-author' name='author' maxLength={limits.author} autoComplete='nickname' />
          <p className='edit-consent'>
            Anyone with the link can read your name, source and edit under{' '}
            <a href='https://creativecommons.org/licenses/by-sa/4.0/' target='_blank' rel='noreferrer'>
              CC BY-SA 4.0
            </a>
            . Your signing key and library stay in this browser. This won’t change Wikipedia.
          </p>
          {error && <p role='alert'>{error}</p>}
          <div className='sign-actions'>
            <button className='fork-primary' type='submit' disabled={busy || wording.trim() === before}>
              {busy ? 'Signing…' : 'Sign and create link'}
            </button>
            {error === keyUnavailable && (
              <button className='text-button' type='submit' value='temporary'>
                Sign for this tab
              </button>
            )}
          </div>
        </form>
        <div className='preview-panel'>
          <h3>Preview changes</h3>
          <div className='history-changes edit-preview'>
            {wording.trim() && wording.trim() !== before ? (
              <DiffBlock before={{ kind: 'paragraph', text: before }} after={{ kind: 'paragraph', text: wording.trim() }} />
            ) : (
              <p>{before}</p>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}

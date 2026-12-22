import { useDraftSigner } from '../components/signing-identity';
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { keyUnavailable, signInBrowser } from '../lib/signing';
import { saveVersion } from '../lib/library';
import { limits, readPassage, type Passage } from '../lib/passage';
import { DiffBlock } from './text';

export function PassageEditor({ passage, onClose }: { passage: Passage; onClose: () => void }) {
  const signer = useDraftSigner();
  const { original, edits } = passage;
  const before = edits.at(-1)?.wording ?? original.quote;
  const [wording, setWording] = useState(before);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const preview = useRef<HTMLDetailsElement>(null);
  useLayoutEffect(() => {
    preview.current!.open = window.matchMedia('(min-width: 801px)').matches;
    const current = dialog.current!;
    current.showModal();
    editor.current!.focus({ preventScroll: true });
    // Close before React removes the dialog so the browser can restore keyboard focus.
    return () => current.close();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || signer.blocked) return;
    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) ?? '').trim();
    const draft = { wording: wording.trim(), reason: field('reason'), author: field('author'), source: field('source') };
    const temporary = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'temporary';
    setError('');
    setBusy(true);
    try {
      const token = await signInBrowser({ kind: 'passage', passage, change: draft }, temporary, signer.account?.publicKey);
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
      <form className='fork-form editor-layout' onSubmit={submit}>
        <div className='edit-fields'>
          <label htmlFor='new-wording'>Your wording</label>
          <textarea
            ref={editor}
            readOnly={busy}
            required
            id='new-wording'
            maxLength={limits.wording}
            rows={5}
            value={wording}
            onChange={(event) => setWording(event.target.value)}
          />
          <label htmlFor='new-reason'>Why change it?</label>
          <input readOnly={busy} required type='text' id='new-reason' name='reason' maxLength={limits.reason} placeholder='Explain what the source adds or corrects' />
          <label htmlFor='new-source'>Source URL</label>
          <input readOnly={busy} required type='url' id='new-source' name='source' maxLength={limits.source} placeholder='https://' />
          <label htmlFor='new-author'>Display name</label>
          <input
            readOnly={busy}
            required
            type='text'
            id='new-author'
            name='author'
            defaultValue={signer.account?.name}
            maxLength={limits.author}
            autoComplete='nickname'
          />
        </div>
        <details ref={preview} className='preview-panel'>
          <summary>Preview changes</summary>
          <div className='history-changes edit-preview'>
            {wording.trim() && wording.trim() !== before ? (
              <DiffBlock before={{ kind: 'paragraph', text: before }} after={{ kind: 'paragraph', text: wording.trim() }} />
            ) : (
              <p>{before}</p>
            )}
          </div>
        </details>
        <div className='edit-finish'>
          <p className='edit-consent'>
            Anyone with this link can read your edit, name and source under{' '}
            <a href='https://creativecommons.org/licenses/by-sa/4.0/' target='_blank' rel='noreferrer'>
              CC BY-SA 4.0
            </a>
            . Your key stays in this browser. Wikipedia is unchanged.
          </p>
          {signer.notice}
          {error && <p role='alert'>{error}</p>}
          <div className='sign-actions'>
            <button className='fork-primary' type='submit' disabled={signer.blocked || busy || wording.trim() === before}>
              {busy ? 'Signing…' : 'Sign and create link'}
            </button>
            {!signer.account && error === keyUnavailable && (
              <button className='text-button' type='submit' value='temporary'>
                Sign for this tab
              </button>
            )}
          </div>
        </div>
      </form>
    </dialog>
  );
}

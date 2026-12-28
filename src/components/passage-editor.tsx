import { localizeError } from '../lib/translations';
import { useTranslation, Trans } from 'react-i18next';
import { useDraftSigner } from '../components/signing-identity';
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { keyUnavailable, signInBrowser } from '../lib/signing';
import { saveVersion } from '../lib/library';
import { limits, readPassage, type AiUse, type Passage } from '../lib/passage';
import { DiffBlock } from './text';

export function PassageEditor({ passage, onClose }: { passage: Passage; onClose: () => void }) {
  const { t } = useTranslation();
  const signer = useDraftSigner();
  const { original, edits } = passage;
  const before = edits.at(-1)?.wording ?? original.quote;
  const [wording, setWording] = useState(before);
  const changed = !!wording.trim() && wording.trim() !== before;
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
    const draft = { wording: wording.trim(), reason: field('reason'), author: field('author'), source: field('source'), ai: field('ai') as AiUse };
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
      setError(cause instanceof Error && cause.constructor === Error ? cause.message : t('could_not_sign_this_version_check_that'));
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
        <h2 id='edit-title'>{t('edit_title', { title: original.title })}</h2>
        <button disabled={busy} type='button' className='text-button' onClick={onClose}>
          {t('cancel')}
        </button>
      </div>
      <form className='fork-form editor-layout' onSubmit={submit}>
        <div className='edit-fields'>
          <label htmlFor='new-wording'>{t('your_text')}</label>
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
          <label htmlFor='new-reason'>{t('why_change_it')}</label>
          <input
            readOnly={busy}
            required
            type='text'
            id='new-reason'
            name='reason'
            maxLength={limits.reason}
            placeholder={t('explain_what_the_source_adds_or_corrects')}
          />
          <label htmlFor='new-source'>{t('link_to_a_source')}</label>
          <input readOnly={busy} required type='url' id='new-source' name='source' maxLength={limits.source} placeholder='https://' />
          <div className='edit-pair'>
            <div>
              <label htmlFor='new-ai'>{t('ai_question')}</label>
              <select id='new-ai' name='ai' required defaultValue='' disabled={busy}>
                <option value='' disabled>
                  {t('ai_choose')}
                </option>
                {(['none', 'checked', 'unchecked'] as const).map((value) => (
                  <option key={value} value={value}>
                    {t('ai_choice_' + value)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor='new-author'>{t('display_name')}</label>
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
          </div>
        </div>
        <details ref={preview} className='preview-panel' hidden={!changed}>
          <summary>{t('preview_changes')}</summary>
          <div className='history-changes edit-preview'>
            {changed && <DiffBlock before={{ kind: 'paragraph', text: before }} after={{ kind: 'paragraph', text: wording.trim() }} />}
          </div>
        </details>
        <div className='edit-finish'>
          <p className='edit-consent'>
            <Trans i18nKey='edit_consent' components={{ license: <a href='https://creativecommons.org/licenses/by-sa/4.0/' target='_blank' rel='noreferrer' /> }} />
          </p>
          {signer.notice}
          {error && <p role='alert'>{localizeError(error)}</p>}
          <div className='sign-actions'>
            <button className='fork-primary' type='submit' disabled={signer.blocked || busy || !changed}>
              {busy ? t('saving') : t('save_and_get_a_link')}
            </button>
            {!signer.account && error === keyUnavailable && (
              <button className='text-button' type='submit' value='temporary'>
                {t('continue_without_saving')}
              </button>
            )}
          </div>
        </div>
      </form>
    </dialog>
  );
}

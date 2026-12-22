import { useRef, useState } from 'react';

export function ShareLink({ label = 'Share this version' }: { label?: string }) {
  const [message, setMessage] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const url = window.location.href;
  async function share() {
    try {
      await navigator.share({ url, title: document.title });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setMessage('Sharing was unavailable. Copy the link instead.');
    }
  }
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
      <label htmlFor='share-link'>{label}</label>
      <div className='search-field'>
        <input ref={field} id='share-link' value={url} readOnly onFocus={(event) => event.target.select()} />
        <button type='button' onClick={copy}>
          Copy link
        </button>
      </div>
      <div className='share-feedback'>
        {typeof navigator.share === 'function' && (
          <button type='button' className='text-button' onClick={() => void share()}>
            Share…
          </button>
        )}
        <span role='status'>{message || (url.length > 2000 ? 'This link contains the signed text. Some apps may shorten long links.' : '')}</span>
      </div>
    </div>
  );
}

import { useRef, useState } from 'react';

export function ShareLink() {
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

import { useTranslation } from 'react-i18next';
import { useRef, useState } from 'react';
import { fileUrl, type SharedFile } from '../lib/link';

export function ShareLink({ label, file }: { label?: string; file?: SharedFile }) {
  const { t } = useTranslation();
  const [message, setMessage] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const url = window.location.href;
  async function share() {
    try {
      await navigator.share({ url, title: document.title });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setMessage(t('sharing_was_unavailable_copy_the_link_instead'));
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setMessage(t('link_copied_label'));
    } catch {
      field.current?.focus();
      field.current?.select();
      setMessage(t('copy_the_selected_link'));
    }
  }

  return (
    <div className='fork-share'>
      <label htmlFor='share-link'>{label ?? t('share_this_version')}</label>
      <div className='search-field'>
        <input ref={field} id='share-link' value={url} readOnly onFocus={(event) => event.target.select()} />
        <button type='button' onClick={copy}>
          {t('copy_link')}
        </button>
      </div>
      <div className='share-feedback'>
        {typeof navigator.share === 'function' && (
          <button type='button' className='text-button' onClick={() => void share()}>
            {t('share')}
          </button>
        )}
        {file && (
          <a href={fileUrl(file)} download={'issue' in file ? 'infinipedia-issue.json' : 'infinipedia-version.json'}>
            {'issue' in file ? t('download_issue_file') : t('download_version_file')}
          </a>
        )}
        <span role='status'>
          {message || (url.length > 2000 ? (file ? t('some_apps_shorten_long_links_send_the') : t('some_apps_shorten_long_links_check_the')) : '')}
        </span>
      </div>
    </div>
  );
}

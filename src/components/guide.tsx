import { useGuideLabels } from '../lib/guide-labels';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Guide } from '../data/guides';
import { pathForTitle } from '../lib/article';
import { sourceLink } from '../lib/source-text';

export function QuestionList({ entries }: { entries: Guide[] }) {
  const { questionLabel } = useGuideLabels();
  return (
    <ul className='question-list'>
      {entries.map((entry) => (
        <li key={entry.slug}>
          <Link to={'/discover/' + entry.slug}>{questionLabel(entry)}</Link>
        </li>
      ))}
    </ul>
  );
}

export function CopyPage({ label, path, page }: { label: string; path?: string; page?: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState('');
  const [fallback, setFallback] = useState('');
  // `page` has a real address, so a pasted link shows its own preview. Everything after # stays with the reader.
  const link = page || path ? new URL(page ?? '#' + path, document.baseURI).href : window.location.href;
  return (
    <span className='copy-page'>
      <button
        type='button'
        className='text-button'
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link);
            setCopied(link);
            window.setTimeout(() => setCopied(''), 1800);
          } catch {
            setFallback(link);
          }
        }}
        aria-live='polite'
      >
        {copied === link ? t('link_copied') : label}
      </button>
      {fallback === link && <input aria-label={t('copy_this_link')} readOnly value={link} onFocus={(event) => event.target.select()} />}
    </span>
  );
}

// Planetary Desk writes the case for Pluto. Every other side has an opening of its own.
export function sidePath({ title, sides }: Guide, index: number) {
  const view = sides[index].opening ? `side-${index + 1}` : index ? 'planetary' : 'baseline';
  return `/wiki/${pathForTitle(title)}?v=${view}`;
}

export function TwoReadings({ guide }: { guide: Guide }) {
  const { t } = useTranslation();
  const { sideLabel } = useGuideLabels();
  return (
    <div className='two-readings'>
      {guide.sides.map(({ label, body, source }, index) => (
        <section key={label}>
          <h2>{sideLabel(guide, index)}</h2>
          <p lang='en'>{body}</p>
          <p className='source-line'>
            {t('source')}{' '}
            <a href={sourceLink(source)} target='_blank' rel='noreferrer'>
              {source.label}
            </a>
          </p>
          <Link className='button' to={sidePath(guide, index)}>
            {t('read_from_this_point_of_view')}
          </Link>
        </section>
      ))}
    </div>
  );
}

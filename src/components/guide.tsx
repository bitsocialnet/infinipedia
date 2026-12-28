import { useGuideLabels } from '../lib/guide-labels';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { guides, type Guide } from '../data/guides';
import { sourceLink } from '../lib/source-text';

export function QuestionList({ entries }: { entries: Guide[] }) {
  const { questionLabel, topicLabel } = useGuideLabels();
  return (
    <ul className='question-list'>
      {entries.map((entry) => (
        <li key={entry.slug}>
          <Link to={'/discover/' + entry.slug}>
            <span>{questionLabel(entry)}</span>
            <small>{topicLabel(entry.topic)}</small>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function RandomQuestion({ except }: { except?: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <button
      className='text-button surprise'
      type='button'
      onClick={() => {
        const options = guides.filter((guide) => guide.slug !== except);
        void navigate('/discover/' + options[Math.floor(Math.random() * options.length)].slug);
      }}
    >
      {t('random_question')}
    </button>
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

export function TwoReadings({ guide }: { guide: Guide }) {
  const { sideLabel } = useGuideLabels();
  return (
    <div className='two-readings'>
      {guide.sides.map(({ heading, body, source }, index) => (
        <section key={heading}>
          <h2>{sideLabel(guide, index)}</h2>
          <p lang='en'>{body}</p>
          <a href={sourceLink(source)} target='_blank' rel='noreferrer'>
            {source.label}
          </a>
        </section>
      ))}
    </div>
  );
}

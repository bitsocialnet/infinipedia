import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { guides, type Guide } from '../data/guides';

export function QuestionList({ entries }: { entries: Guide[] }) {
  return (
    <ul className='question-list'>
      {entries.map((entry) => (
        <li key={entry.slug}>
          <Link to={'/discover/' + entry.slug}>
            <span>{entry.question}</span>
            <small>{entry.topic}</small>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function RandomQuestion({ except }: { except?: string }) {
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
      Random question
    </button>
  );
}

export function CopyPage({ label, path }: { label: string; path?: string }) {
  const [copied, setCopied] = useState('');
  const [fallback, setFallback] = useState('');
  const link = path ? new URL('#' + path, document.baseURI).href : window.location.href;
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
        {copied === link ? 'Link copied' : label}
      </button>
      {fallback === link && <input aria-label='Copy this link' readOnly value={link} onFocus={(event) => event.target.select()} />}
    </span>
  );
}

export function TwoReadings({ guide }: { guide: Guide }) {
  return (
    <div className='two-readings'>
      {guide.sides.map(({ heading, body, source }) => (
        <section key={heading}>
          <h2>{heading}</h2>
          <p>{body}</p>
          <a href={source.url} target='_blank' rel='noreferrer'>
            {source.label}
          </a>
        </section>
      ))}
    </div>
  );
}

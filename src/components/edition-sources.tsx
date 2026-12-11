import type { EditionSource } from '../lib/edition';

export function EditionSources({ sources }: { sources: EditionSource[] }) {
  return (
    <div className='edition-sources'>
      <strong>Sources for this lead</strong>
      <ul>
        {sources.map((source, index) => (
          <li key={index}>
            <a href={source.url} rel='noreferrer'>
              {source.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

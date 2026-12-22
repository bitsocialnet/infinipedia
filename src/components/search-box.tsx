import { useTranslation } from 'react-i18next';
import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { curatedArticles } from '../data/articles';
import { guideForTitle, guides } from '../data/guides';
import { planetaryTitles } from '../data/planetary-baselines';
import { useEdition } from '../lib/edition-store';
import { pathForTitle } from '../lib/article';
import { searchTitles, wikipediaSearch } from '../lib/wikipedia';

const curatedTitles = [...new Set([...Object.keys(curatedArticles), ...guides.map((guide) => guide.title)])];

export const versionCount = (title: string, hasEdition: boolean) => {
  const curated = Object.hasOwn(curatedArticles, title) ? curatedArticles[title] : undefined;
  const examples = curated ? new Set(curated.index.map((entry) => entry.revision)).size : 0;
  return 1 + examples + Number(hasEdition && planetaryTitles.includes(title)) + Number(!!guideForTitle(title));
};

export function SearchBox({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const { edition } = useEdition();
  const navigate = useNavigate();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const trimmed = query.trim();
  const { title: titleQuery, query: targetQuery } = wikipediaSearch(trimmed);

  useEffect(() => {
    if (!trimmed || /^https?:\/\//i.test(trimmed)) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchTitles(trimmed, controller.signal)
        .then((titles) => {
          setResults(titles);
          setActive(-1);
        })
        .catch(() => {
          // Suggestions are optional; typing a title and pressing Enter still works without them.
        });
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  const lower = trimmed.toLowerCase();
  const curatedMatches = lower ? curatedTitles.filter((title) => title.toLowerCase().includes(lower)) : [];
  const options = /^https?:\/\//i.test(trimmed)
    ? titleQuery
      ? [titleQuery]
      : []
    : trimmed
      ? [...curatedMatches, ...results.filter((title) => !curatedMatches.includes(title))].slice(0, 8)
      : [];
  const expanded = open && options.length > 0;

  const go = (title: string) => {
    setOpen(false);
    setQuery('');
    setResults([]);
    navigate(`/wiki/${pathForTitle(title)}` + targetQuery);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const chosen = active >= 0 ? options[active] : (options.find((option) => option.toLowerCase() === titleQuery.toLowerCase()) ?? titleQuery);
    if (chosen) go(chosen);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && options.length) {
      event.preventDefault();
      setOpen(true);
      setActive((index) => (index + 1) % options.length);
    } else if (event.key === 'ArrowUp' && options.length) {
      event.preventDefault();
      setActive((index) => (index <= 0 ? options.length - 1 : index - 1));
    } else if (event.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    }
  };

  return (
    <form role='search' className={compact ? 'search search-compact' : 'search'} onSubmit={onSubmit}>
      <label htmlFor={`${listId}-input`} className={compact ? 'visually-hidden' : 'search-label'}>
        {t('look_up_any_article')}
      </label>
      <div className='search-field'>
        <input
          id={`${listId}-input`}
          type='search'
          role='combobox'
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete='list'
          aria-activedescendant={expanded && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete='off'
          spellCheck={false}
          placeholder={compact ? t('search_or_paste_a_wikipedia_link') : t('article_title_or_english_wikipedia_link')}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setResults([]);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
        />
        <button type='submit'>{t('read')}</button>
      </div>
      {trimmed && !titleQuery && (
        <p className='search-hint' role='status'>
          {t('use_a_title_or_an_english_wikipedia')}
        </p>
      )}
      {expanded && (
        <ul id={listId} role='listbox' className='search-options'>
          {options.map((title, index) => {
            const versions = versionCount(title, !!edition);
            return (
              <li
                key={title}
                id={`${listId}-${index}`}
                role='option'
                aria-selected={index === active}
                // Keep focus in the input so the list stays open until the choice lands.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => go(title)}
              >
                <span>{title}</span>
                {versions > 1 && <span className='search-option-note'>{t('versions_number', { number: versions })}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </form>
  );
}

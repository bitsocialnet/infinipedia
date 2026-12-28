import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { guideForTitle } from '../data/guides';
import { viewsOf, type Article, type Version } from '../lib/article';
import { useCatalog, useViewNames } from '../lib/catalog';
import { useGuideLabels } from '../lib/guide-labels';
import type { Shelf } from '../lib/issue-version';
import { useDismiss } from '../lib/use-dismiss';

// Wikipedia puts its languages beside the title. Points of view sit in the same place and work the same way.
export function ViewPicker({ article, current, shelves, linkTo }: { article: Article; current: Version; shelves: Shelf[]; linkTo: (query: string) => string }) {
  const { t } = useTranslation();
  const { viewName, writtenBy } = useViewNames(article.title);
  const { questionLabel } = useGuideLabels();
  const catalog = useCatalog();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const guide = guideForTitle(article.title);
  const views = viewsOf(article);
  // Written for a paragraph that has since changed on Wikipedia. The edit is still there to read on its own page.
  const older = shelves.flatMap(({ id, selections }) => {
    const selection = selections.find(({ passage }) => passage.original.title === article.title);
    return selection && !article.versions.some(({ groups }) => groups.includes(id)) ? [{ id, selection }] : [];
  });
  const count = views.length + older.length;
  const add = linkTo('edit=1');

  useDismiss(box, open, () => setOpen(false));

  if (count === 1)
    return (
      <Link className='view-button' to={add}>
        <svg width='16' height='16' viewBox='0 0 16 16' fill='none' stroke='currentColor' strokeWidth='1.75' aria-hidden='true'>
          <path d='M8 3v10M3 8h10' />
        </svg>
        {t('add_a_point_of_view')}
      </Link>
    );

  return (
    <div
      className='view-picker'
      ref={box}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button type='button' className='view-button' ref={button} aria-expanded={open} aria-controls='view-menu' onClick={() => setOpen(!open)}>
        {t('points_of_view_count', { number: count })}
        <svg width='16' height='16' viewBox='0 0 16 16' fill='none' stroke='currentColor' strokeWidth='1.75' aria-hidden='true'>
          <path d='m4 6 4 4 4-4' />
        </svg>
      </button>
      <div className='view-menu' id='view-menu' hidden={!open}>
        <p className='view-menu-title'>{guide ? questionLabel(guide) : t('choose_a_point_of_view')}</p>
        <ul>
          {views.map((version) => (
            <li key={version.cid}>
              <Link to={linkTo('v=' + version.groups[0])} aria-current={version.cid === current.cid ? 'true' : undefined} onClick={() => setOpen(false)}>
                <strong>{viewName(version)}</strong>
                <small>{writtenBy(version)}</small>
              </Link>
            </li>
          ))}
          {older.map(({ id, selection }) => (
            <li key={id}>
              <Link to={'/v/' + selection.token}>
                <strong>{catalog[id]?.name ?? selection.passage.edits.at(-1)!.author}</strong>
                <small>{t('written_for_earlier_text')}</small>
              </Link>
            </li>
          ))}
        </ul>
        <div className='view-menu-more'>
          <Link to={add} onClick={() => setOpen(false)}>
            {t('add_your_point_of_view')}
          </Link>
          <Link to='/groups'>{t('choose_which_opens_first')}</Link>
        </div>
      </div>
    </div>
  );
}

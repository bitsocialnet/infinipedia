import { useTranslation } from 'react-i18next';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Block } from '../lib/blocks';
import { jumpTo } from './rich-text';

// Use the selected version's headings. A signed excerpt or a pinned example has
// no Wikipedia section map, and may still have a full outline of its own.
export function Contents({ blocks }: { blocks: Block[] }) {
  const { t } = useTranslation();
  const headings = useMemo(() => blocks.flatMap((block, index) => (block.kind === 'heading' ? [{ ...block, index }] : [])), [blocks]);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(() => !matchMedia('(max-width: 820px)').matches);
  const toggle = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    const mobile = matchMedia('(max-width: 820px)');
    const resize = () => setOpen(!mobile.matches);
    const close = (event: Event) => {
      if (mobile.matches && !nav.current?.contains(event.target as Node)) setOpen(false);
    };
    mobile.addEventListener('change', resize);
    document.addEventListener('pointerdown', close);
    document.addEventListener('focusin', close);
    return () => {
      mobile.removeEventListener('change', resize);
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('focusin', close);
    };
  }, []);

  useEffect(() => {
    const root = document.querySelector('.passages');
    if (!root || !headings.length) return;
    const nodes = headings.map(({ index }) => document.getElementById('passage-' + index)!);
    let frame = 0;
    const update = () => {
      frame = 0;
      // Only measure log(n) offsets, even for articles with hundreds of headings.
      let low = 0;
      let high = nodes.length;
      // Match jumpTo's scroll margin, including on phones. Section headings can be adjacent.
      const threshold = parseFloat(getComputedStyle(nodes[0]).scrollMarginTop) + 4;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (nodes[mid].getBoundingClientRect().top <= threshold) low = mid + 1;
        else high = mid;
      }
      setActive(headings[low - 1]?.index ?? -1);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, [headings]);

  useEffect(() => {
    const box = list.current;
    const selected = box?.querySelector('[aria-current]');
    if (!open || !box || !selected) return;
    // Keep the location visible without ever scrolling the article itself.
    const bounds = box.getBoundingClientRect();
    const item = selected.getBoundingClientRect();
    if (item.bottom > bounds.bottom) box.scrollTop += item.bottom - bounds.bottom;
    if (item.top < bounds.top) box.scrollTop -= bounds.top - item.top;
  }, [active, open]);

  function go(index: number) {
    if (matchMedia('(max-width: 820px)').matches) setOpen(false);
    if (index === -1) {
      document.getElementById('content')?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    } else jumpTo(index);
  }

  return (
    <nav
      className='article-outline'
      ref={nav}
      aria-label={t('article_contents')}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <h2>
        <button type='button' className='contents-toggle' ref={toggle} aria-expanded={open} aria-controls='contents-links' onClick={() => setOpen(!open)}>
          {t('contents')}
          <svg width='16' height='16' viewBox='0 0 16 16' aria-hidden='true' fill='none' stroke='currentColor' strokeWidth='1.5'>
            <path d='m4 6 4 4 4-4' />
          </svg>
        </button>
      </h2>
      <div className='contents-links' ref={list} id='contents-links' hidden={!open}>
        <button type='button' aria-current={active === -1 ? 'location' : undefined} onClick={() => go(-1)}>
          {t('introduction')}
        </button>
        {headings.map(({ text, index, level }) => (
          <button type='button' key={index} lang='en' className={'depth-' + level} aria-current={active === index ? 'location' : undefined} onClick={() => go(index)}>
            {text}
          </button>
        ))}
      </div>
    </nav>
  );
}

import { useTranslation } from 'react-i18next';
import type { Formula } from '../lib/formula';
import { createElement, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { pathForTitle } from '../lib/article';
import { detached, webUrl, type Figure, type Reading, type Run, type Table } from '../lib/reader';
import { apiUrl } from '../lib/wikipedia';

function articleTarget(href: string) {
  const url = webUrl(href);
  if (url?.origin !== 'https://en.wikipedia.org' || !url.pathname.startsWith('/wiki/') || url.search) return;
  try {
    const title = decodeURIComponent(url.pathname.slice(6)).replaceAll('_', ' ');
    if (!title || /^(?:Category|Wikipedia|Help|Special|User|Portal|Talk|File|Template|Media|Draft|Module):/i.test(title)) return;
    return '/wiki/' + pathForTitle(title) + (url.hash ? '?section=' + encodeURIComponent(decodeURIComponent(url.hash.slice(1))) : '');
  } catch {
    return;
  }
}

export function jumpTo(index: number) {
  const section = document.getElementById('passage-' + index);
  section?.focus({ preventScroll: true });
  section?.scrollIntoView({ block: 'start' });
}

function mathNode(node: Formula | string, i: number): ReactNode {
  if (typeof node === 'string') return node;
  return createElement(node.name, { ...node.attrs, key: i }, ...node.children.map(mathNode));
}

function Inline({ runs, reading, showNote }: { runs: Run[]; reading: Reading; showNote?: (id: string) => void }) {
  const { t } = useTranslation();
  return runs.map(({ text, formula, emphasis: Tag, href, reference }, i) => {
    if (formula)
      return (
        <span className='formula' key={i}>
          {mathNode(formula, i)}
        </span>
      );
    const body = Tag ? <Tag>{text}</Tag> : text;
    if (reference && showNote && reading.references.has(reference))
      return (
        <sup key={i}>
          <button
            type='button'
            className='citation'
            aria-label={t('numbered_reference', { number: text.replaceAll('[', '').replaceAll(']', '') })}
            onClick={() => showNote(reference)}
          >
            {text}
          </button>
        </sup>
      );
    if (href?.startsWith('#')) {
      const target = reading.sections.get(href.slice(1));
      if (target !== undefined)
        return (
          <button key={i} className='section-link' type='button' onClick={() => jumpTo(target)}>
            {body}
          </button>
        );
    } else if (href) {
      const to = articleTarget(href);
      if (to)
        return (
          <Link key={i} to={to}>
            {body}
          </Link>
        );
      return (
        <a key={i} href={webUrl(href)?.href} rel='noreferrer'>
          {body}
        </a>
      );
    }
    return <span key={i}>{body}</span>;
  });
}

export function RichText({ reading, runs }: { reading: Reading; runs: Run[] }) {
  const { t } = useTranslation();
  const [note, setNote] = useState('');
  const citation = reading.references.get(note);
  return (
    <>
      <p lang='en'>
        <Inline runs={runs} reading={reading} showNote={(id) => setNote(note === id ? '' : id)} />
      </p>
      {citation && (
        <aside className='reference-note' aria-label={t('reference')} aria-live='polite'>
          <Inline runs={citation} reading={reading} />
          <button type='button' className='text-button' onClick={() => setNote('')}>
            {t('close_reference')}
          </button>
        </aside>
      )}
    </>
  );
}

export function ReferenceList({ ids, reading }: { ids: string[]; reading: Reading }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <details className='reference-list' onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>{ids.length === 1 ? t('1_reference') : t('references_count', { number: ids.length })}</summary>
      {open && (
        <ol lang='en'>
          {ids.map((id, index) => (
            <li key={index}>
              <Inline reading={reading} runs={reading.references.get(id) ?? []} />
            </li>
          ))}
        </ol>
      )}
    </details>
  );
}

export function ArticleTable({ table, reading }: { table: Table; reading: Reading }) {
  const { t } = useTranslation();
  return (
    <details className='article-table' open={table.rows.length <= 20}>
      <summary>
        {table.caption || t('table')} · {t('row_count', { number: table.rows.length })}
      </summary>
      <div tabIndex={0} role='region' aria-label={table.caption || t('article_table')}>
        <table lang='en'>
          <tbody>
            {table.rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => {
                  const Cell = cell.heading ? 'th' : 'td';
                  return (
                    <Cell key={j} colSpan={cell.colSpan} rowSpan={cell.rowSpan}>
                      {cell.runs.some((run) => run.reference) ? <RichText reading={reading} runs={cell.runs} /> : <Inline reading={reading} runs={cell.runs} />}
                    </Cell>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

type ImageInfo = { thumburl?: string; extmetadata?: Record<string, { value: string }> };
type Photo = { src: string; credit: string; license: string; licenseUrl?: string };
const plain = (html = '') => detached(html).textContent.trim();

// The Commons file page carries the full credit. Only show thumbnails with usable author and license metadata.
async function loadPhotos(files: string[], signal: AbortSignal) {
  const response = await fetch(
    apiUrl({
      action: 'query',
      prop: 'imageinfo',
      titles: files.join('|'),
      iiprop: 'url|extmetadata',
      iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl',
      iiurlwidth: '500',
    }),
    { signal, credentials: 'omit', referrerPolicy: 'no-referrer' },
  );
  if (!response.ok) return {};
  const { query } = (await response.json()) as { query?: { pages: { title: string; imageinfo?: ImageInfo[] }[] } };
  const result: Record<string, Photo> = {};
  for (const page of query?.pages ?? []) {
    const info = page.imageinfo?.[0];
    const meta = info?.extmetadata;
    const url = info?.thumburl && webUrl(info.thumburl);
    const credit = plain(meta?.Artist?.value);
    const license = plain(meta?.LicenseShortName?.value);
    if (
      !credit ||
      !license ||
      !url ||
      !['https://upload.wikimedia.org', 'https://thumb.wikimedia.org'].includes(url.origin) ||
      !url.pathname.startsWith('/wikipedia/commons/')
    )
      continue;
    result[page.title] = { src: url.href, credit, license, licenseUrl: webUrl(meta?.LicenseUrl?.value ?? '')?.href };
  }
  return result;
}

export function usePhotos(reading?: Reading) {
  const [photos, setPhotos] = useState<Record<string, Photo>>({});
  useEffect(() => {
    if (!reading) return;
    const files = [...new Set([reading.picture ?? [], ...reading.figures.values()].flat().map((entry) => entry.file))].slice(0, 16);
    if (!files.length) return;
    const controller = new AbortController();
    void loadPhotos(files, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setPhotos(data);
      })
      .catch(() => {
        /* File and credit links are available without a thumbnail. */
      });
    return () => controller.abort();
  }, [reading]);
  return photos;
}

export function Illustration({ figure, photo }: { figure: Figure; photo?: Photo }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  const fileLink = 'https://commons.wikimedia.org/wiki/' + pathForTitle(figure.file);
  const visible = photo && !failed;
  return (
    <figure className='illustration'>
      {visible && <img loading='lazy' referrerPolicy='no-referrer' onError={() => setFailed(true)} src={photo.src} alt={figure.alt || figure.caption} />}
      <figcaption>
        {visible && figure.caption && <p>{figure.caption}</p>}
        <a href={fileLink}>{visible ? photo.credit : t('view_image_on_commons')}</a>
        {visible && <> · {photo.licenseUrl ? <a href={photo.licenseUrl}>{photo.license}</a> : photo.license}</>}
        {!visible && figure.caption && <span> · {figure.caption}</span>}
      </figcaption>
    </figure>
  );
}

// The box beside the opening. Its facts start folded on a phone, where they would push the article off the screen.
export function Infobox({ title, reading, photos }: { title: string; reading: Reading; photos: Record<string, Photo> }) {
  const { t } = useTranslation();
  const [open] = useState(() => matchMedia('(min-width: 821px)').matches);
  const { picture, facts } = reading;
  return (
    <aside className='infobox' aria-label={t('quick_facts')}>
      <p className='infobox-title' lang='en'>
        {title}
      </p>
      {picture && <Illustration figure={picture} photo={photos[picture.file]} />}
      {facts.length > 0 && (
        <details open={open}>
          <summary>{t('quick_facts')}</summary>
          <dl lang='en'>
            {facts.map(([label, runs], index) =>
              runs.length ? (
                <div key={index}>
                  <dt>{label}</dt>
                  <dd>
                    <RichText runs={runs} reading={reading} />
                  </dd>
                </div>
              ) : (
                <div key={index} className='infobox-heading'>
                  <dt>{label}</dt>
                </div>
              ),
            )}
          </dl>
        </details>
      )}
    </aside>
  );
}

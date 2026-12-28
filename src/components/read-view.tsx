import { useTranslation, Trans } from 'react-i18next';
import { useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { changedBlocks } from '../lib/align';
import type { Article, Version } from '../lib/article';
import { useViewNames } from '../lib/catalog';
import { limits, type Passage } from '../lib/passage';
import { wikipediaRevisionUrl } from '../lib/wikipedia';
import { EditionSources } from './edition-sources';
import { ArticleTable, Illustration, Infobox, jumpTo, ReferenceList, RichText, usePhotos } from './rich-text';
import { SelectionCredit } from './selection';
import { BlockText, formatDate } from './text';

type Props = { article: Article; version: Version; editing: boolean; linkTo: (page: string, query?: string) => string; onEdit: (passage: Passage) => void };

function Origin({ article, version, linkTo }: Pick<Props, 'article' | 'version' | 'linkTo'>) {
  const { t } = useTranslation();
  const { viewName, writtenBy } = useViewNames(article.title);
  const [params] = useSearchParams();
  const { live, baseline } = article;
  const wikiLink = <a href={wikipediaRevisionUrl(baseline.wikipediaRevision)} />;
  if (version.groups[0] !== 'baseline')
    return (
      <p className='origin origin-view'>
        <strong>{t('point_of_view_name', { name: viewName(version) })}</strong> {t('sentence', { text: writtenBy(version) })} {t('highlight_explanation')}{' '}
        <Link to={linkTo('/compare', 'v=' + version.groups[0])}>{t('compare')}</Link>
      </p>
    );
  if (!live) return <p className='origin origin-view'>{t('wikipedia_unreachable', { date: formatDate(baseline.snapshotAt + 'T00:00:00Z') })}</p>;
  if (params.has('oldid'))
    return (
      <p className='origin origin-view'>
        <Trans i18nKey='old_wikipedia_text' components={{ wikiLink }} /> <Link to={linkTo('').split('?')[0]}>{t('latest_article')}</Link>
      </p>
    );
  return (
    <p className='origin'>
      <Trans i18nKey='from_wikipedia' components={{ wikiLink }} />
    </p>
  );
}

export function ReadView({ article, version, editing, linkTo, onEdit }: Props) {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const selections = version.selections ?? [];
  const parent = version.parent ?? version;
  const original = article.versions.at(-1)!;
  const reading = article.baseline.reading;
  const photos = usePhotos(reading);
  const section = params.get('section');
  useEffect(() => {
    const index = section ? reading?.sections.get(section) : undefined;
    if (index !== undefined) jumpTo(index);
  }, [section, reading]);
  const changed = useMemo(() => (version === original ? new Set<number>() : changedBlocks(version.blocks, original.blocks)), [version, original]);

  const edit = (index: number, text: string) => {
    const known = selections.find((selection) => selection.index === index);
    onEdit(
      known?.passage ?? {
        edits: [],
        original: {
          title: article.title,
          revision: article.baseline.wikipediaRevision,
          version: parent.sourceId ?? parent.cid,
          live: article.live,
          passage: index,
          quote: text,
        },
      },
    );
  };

  // Lists, tables and pictures that stand before a paragraph, or after the last one.
  const before = (index: number) => (
    <>
      {reading?.referenceLists.get(index)?.map((ids, i) => (
        <ReferenceList key={i} ids={ids} reading={reading} />
      ))}
      {reading?.tables.get(index)?.map((table, i) => (
        <ArticleTable key={i} table={table} reading={reading} />
      ))}
    </>
  );
  const pictures = (index: number) => reading?.figures.get(index)?.map((figure, i) => <Illustration key={i} figure={figure} photo={photos[figure.file]} />);
  const box = reading && (reading.picture || reading.facts.length > 0) && <Infobox title={article.title} reading={reading} photos={photos} />;

  return (
    <article className='reading' aria-label={article.title}>
      {editing ? (
        <div className='edit-banner' role='status'>
          <p>{t('choose_a_paragraph_to_edit')}</p>
          <Link to={linkTo('', params.has('v') ? 'v=' + version.groups[0] : '')}>{t('cancel')}</Link>
        </div>
      ) : (
        <Origin article={article} version={version} linkTo={linkTo} />
      )}
      <div className={editing ? 'passages selecting' : 'passages'}>
        {version.blocks.map((block, index) => {
          const change = selections.find((selection) => selection.index === index);
          const own = changed.has(index);
          const lang = change ? undefined : 'en';
          return (
            <div
              key={index}
              id={'passage-' + index}
              tabIndex={block.kind === 'heading' || own ? -1 : undefined}
              className={own && !editing ? 'passage passage-own' : 'passage'}
            >
              {index === 0 && box}
              {pictures(index)}
              <div className='passage-text'>
                {before(index)}
                {editing && block.kind === 'paragraph' && block.text.length <= limits.wording ? (
                  <button type='button' lang={lang} className='choose-passage' onClick={() => edit(index, block.text)}>
                    {block.text}
                  </button>
                ) : reading && block.kind === 'paragraph' && !own ? (
                  <RichText reading={reading} runs={reading.lines[index]} />
                ) : (
                  <BlockText block={block} lang={lang} />
                )}
                {editing && block.kind === 'paragraph' && block.text.length > limits.wording && <small>{t('this_paragraph_is_too_long_to_edit')}</small>}
                {change && !editing && <SelectionCredit selection={change} article={article} />}
                {index === 0 && !change && !editing && parent.history[0].sources && <EditionSources sources={parent.history[0].sources} />}
              </div>
            </div>
          );
        })}
        {before(version.blocks.length)}
        {pictures(version.blocks.length)}
      </div>
      <p className='attribution'>
        <Trans
          i18nKey='text_attribution'
          components={{
            wikiLink: <a href={wikipediaRevisionUrl(article.baseline.wikipediaRevision)} />,
            license: <a href='https://creativecommons.org/licenses/by-sa/4.0/' />,
          }}
        />
      </p>
    </article>
  );
}

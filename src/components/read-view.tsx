import { useGuideLabels } from '../lib/guide-labels';
import i18next from 'i18next';
import { useTranslation, Trans } from 'react-i18next';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCatalog } from '../lib/catalog';
import type { GroupId } from '../data/groups';
import { marginNotes, type MarginNote } from '../lib/align';
import { pathForTitle, versionLabel, type Article, type Version } from '../lib/article';
import { articleSource, wikipediaRevisionUrl } from '../lib/wikipedia';
import { EditionSources } from './edition-sources';
import { PlutoSources } from './pluto-sources';
import { BlockText, DiffBlock, formatDate, pigmentVars, Stripes } from './text';
import { ArticleTable, ReferenceList, Illustration, jumpTo, RichText, usePhotos } from './rich-text';
import { curatedArticles } from '../data/articles';
import { SelectionCredit } from './selection';
import { limits, type Passage } from '../lib/passage';
import { guideForTitle } from '../data/guides';

// Versions that read the same at a passage are shown together.
type Gloss = { versions: Version[]; note: MarginNote };

const noteKey = (note: MarginNote) => JSON.stringify(note);

function namesOf(names: string[]) {
  return names.length === 1 ? names[0] : new Intl.ListFormat(document.documentElement.lang).format(names);
}

function differingHere(notes: Gloss[], groupName: (id: GroupId) => string) {
  const versions = notes.flatMap((gloss) => gloss.versions);
  return versions.length === 1 ? i18next.t('version_differs', { name: versionLabel(versions[0], groupName) }) : i18next.t('versions_differ', { number: versions.length });
}

export function ReadView({ article, version, onEdit }: { article: Article; version: Version; onEdit: (passage: Passage) => void }) {
  const { t } = useTranslation();
  const { questionLabel } = useGuideLabels();
  const groups = useCatalog();
  const groupName = (id: GroupId) => groups[id].name;
  const [open, setOpen] = useState<number | null>(null);
  const [params] = useSearchParams();
  const [choosing, setChoosing] = useState(params.get('edit') === '1');
  const selection = version.selection;
  const parent = selection ? article.versions.find((v) => v.cid === selection.passage.original.version)! : version;
  const reading = article.baseline.reading;
  const photos = usePhotos(reading);
  const section = params.get('section');
  const source = articleSource(params);
  useEffect(() => {
    if (!section || !reading) return;
    const index = reading.sections.get(section);
    if (index !== undefined) jumpTo(index);
  }, [section, reading]);
  const path = '/wiki/' + pathForTitle(article.title);
  const others = article.versions.filter((other) => other.cid !== version.cid);

  // For each block of this version, the other versions that read differently there.
  const glosses = useMemo(() => {
    const byBlock = new Map<number, Gloss[]>();
    for (const other of article.versions) {
      if (other.cid === version.cid) continue;
      for (const [index, note] of marginNotes(version.blocks, other.blocks)) {
        const glosses = byBlock.get(index) ?? [];
        const same = glosses.find((gloss) => noteKey(gloss.note) === noteKey(note));
        if (same) same.versions.push(other);
        else glosses.push({ versions: [other], note });
        byBlock.set(index, glosses);
      }
    }
    return byBlock;
  }, [article, version]);

  const writer = groups[version.groups[0]].writer;
  const guide = guideForTitle(article.title);
  const differing = glosses.size;
  const first = selection?.passage.original.passage ?? version.blocks.findIndex((_, index) => glosses.has(index));
  const showDifference = first >= 0 && !choosing && (
    <button
      type='button'
      className='text-button'
      onClick={() => {
        setOpen(first);
        jumpTo(first);
      }}
    >
      {selection ? t('see_this_change') : differing === 1 ? t('show_the_difference') : t('first_difference', { number: differing })}
    </button>
  );

  return (
    <article className='reading' aria-labelledby='reading-byline'>
      <div className='read-actions'>
        <button
          className='fork-primary'
          type='button'
          aria-pressed={choosing}
          onClick={() => {
            setChoosing(!choosing);
            setOpen(null);
          }}
        >
          {choosing ? t('cancel_selection') : t('write_a_version')}
        </button>
        {!article.live && <Link to={path + '?full=1&v=baseline'}>{t('read_full_wikipedia_article')}</Link>}
        {article.live && Object.hasOwn(curatedArticles, article.title) && <Link to={path + '?v=baseline'}>{t('view_example_editions')}</Link>}
      </div>
      {choosing && (
        <p className='choose-note' role='status'>
          {t('choose_a_paragraph_to_rewrite_youll_be')}
        </p>
      )}
      {guide && !choosing && (
        <Link to={'/discover/' + guide.slug} className='article-question'>
          {questionLabel(guide)}
        </Link>
      )}
      {article.live && writer === 'import' ? (
        <p className='live-credit' id='reading-byline'>
          <Trans i18nKey='from_wikipedia' components={{ wikiLink: <a href={wikipediaRevisionUrl(article.baseline.wikipediaRevision)} /> }} />
          {showDifference}
        </p>
      ) : (
        <div className='byline' style={{ '--pigment': groups[version.groups[0]].pigment } as CSSProperties}>
          <Stripes ids={version.groups} />
          <div>
            <p id='reading-byline' className='byline-who'>
              {version.groups[0] === 'baseline' ? t('the_wikipedia_baseline') : t('version_published_by', { name: versionLabel(version, groupName) })}
            </p>
            <p className='byline-detail'>
              {selection && <>{t('signed_selection', { author: selection.passage.edits.at(-1)!.author })} </>}
              {writer === 'edition' && t('verified_against_the_planetary_desk_signing_key') + ' '}
              {writer === 'guide' && t('ai_assisted_opening_with_sources_the_rest') + ' '}
              {(writer === 'ai' || writer === 'people') && t('example_edition') + ' '}
              {writer === 'import' &&
                (article.live ? t('loaded_from_wikipedia_just_now') + ' ' : t('imported_wikipedia', { date: formatDate(article.baseline.snapshotAt + 'T00:00:00Z') }))}
              {!selection && others.length > 0 && !differing && t('other_versions_use_the_same_text')}
              {showDifference}
            </p>
          </div>
        </div>
      )}

      {reading && reading.facts.length > 0 && (
        <div className='reading-index'>
          <details>
            <summary>{t('quick_facts')}</summary>
            <dl lang='en'>
              {reading.facts.map(([label, runs], index) => (
                <div key={index}>
                  <dt>{label}</dt>
                  <dd>
                    <RichText runs={runs} reading={reading} />
                  </dd>
                </div>
              ))}
            </dl>
          </details>
        </div>
      )}
      <div className={choosing ? 'passages selecting' : 'passages'}>
        {version.blocks.map((block, index) => {
          const change = selection?.passage.original.passage === index ? selection : undefined;
          const notes = glosses.get(index);
          const expanded = open === index;
          const panelId = `gloss-${index}`;
          return (
            <div
              key={index}
              id={'passage-' + index}
              tabIndex={block.kind === 'heading' || notes || change ? -1 : undefined}
              className={notes ? 'passage passage-glossed' : 'passage'}
            >
              <div className='passage-text'>
                {reading?.referenceLists.get(index)?.map((ids, i) => (
                  <ReferenceList key={i} ids={ids} reading={reading} />
                ))}
                {reading?.tables.get(index)?.map((table, i) => (
                  <ArticleTable key={i} table={table} reading={reading} />
                ))}
                {block.kind === 'paragraph' && choosing ? (
                  block.text.length <= limits.wording ? (
                    <button
                      type='button'
                      lang={change ? undefined : 'en'}
                      className='choose-passage'
                      onClick={() =>
                        onEdit(
                          change?.passage ?? {
                            edits: [],
                            original: {
                              title: article.title,
                              revision: article.baseline.wikipediaRevision,
                              version: parent.cid,
                              live: article.live,
                              passage: index,
                              quote: block.text,
                            },
                          },
                        )
                      }
                    >
                      {block.text}
                    </button>
                  ) : (
                    <>
                      <BlockText block={block} lang={change ? undefined : 'en'} />
                      <small>{t('this_paragraph_is_too_long_to_share')}</small>
                    </>
                  )
                ) : reading && block.kind === 'paragraph' && !change && parent.blocks[index].text === article.versions.at(-1)!.blocks[index]?.text ? (
                  <RichText reading={reading} runs={reading.lines[index]} />
                ) : (
                  <BlockText block={block} lang={change ? undefined : 'en'} />
                )}
                {change && <SelectionCredit selection={change} />}
                {index === 0 && !change && parent.history[0].sources && <EditionSources sources={parent.history[0].sources} />}
                {notes && expanded && (
                  <div id={panelId} className='gloss-panel'>
                    {notes.map(({ versions, note }) => {
                      const ids = versions.flatMap((other) => other.groups);
                      const names = namesOf(ids.map(groupName));
                      return (
                        <section key={versions[0].cid} className='gloss' style={pigmentVars(version.groups[0], ids[0])} aria-label={t('here', { names })}>
                          <p className='gloss-who'>
                            <Stripes ids={ids} />
                            {note.changed && note.replacedBy.length === 0
                              ? ids.length === 1
                                ? t('omits', { names })
                                : t('omit', { names })
                              : ids.length === 1
                                ? t('reads', { names })
                                : t('read_versions', { names })}
                          </p>
                          {note.changed &&
                            note.replacedBy.map((replacement, offset) => (
                              <div key={offset} className='gloss-text'>
                                <DiffBlock before={offset === 0 ? block : undefined} after={replacement} mode='gloss' />
                              </div>
                            ))}
                          {note.insertedAfter.length > 0 && (
                            <>
                              <p className='gloss-who'>{note.changed ? t('then_adds') : ids.length === 1 ? t('adds', { names }) : t('add_versions', { names })}</p>
                              {note.insertedAfter.map((added, offset) => (
                                <div key={offset} className='gloss-text'>
                                  <DiffBlock after={added} />
                                </div>
                              ))}
                            </>
                          )}
                          <p className='gloss-links'>
                            {versions.map((other) => (
                              <Link key={other.cid} className='gloss-link' to={path + '?v=' + other.groups[0] + (source.size ? '&' + source : '')}>
                                {t('read_group_version', { group: groups[other.groups[0]].name })}
                              </Link>
                            ))}
                          </p>
                        </section>
                      );
                    })}
                    {article.title === 'Pluto' && index === 0 && <PlutoSources />}
                  </div>
                )}
              </div>
              {reading?.figures.get(index)?.map((figure, i) => (
                <Illustration key={i} figure={figure} photo={photos[figure.file]} />
              ))}
              {notes && !choosing && (
                <div className='passage-margin'>
                  <button
                    type='button'
                    className='margin-mark'
                    aria-expanded={expanded}
                    aria-controls={expanded ? panelId : undefined}
                    onClick={() => setOpen(expanded ? null : index)}
                  >
                    <span className='margin-bars' aria-hidden='true'>
                      {notes
                        .flatMap(({ versions }) => versions)
                        .map((other) => (
                          <span key={other.cid} style={{ '--pigment': groups[other.groups[0]].pigment } as CSSProperties} />
                        ))}
                    </span>
                    <span className='margin-label'>
                      {differingHere(notes, groupName)}
                      <span className='margin-action'>{expanded ? t('hide') : t('show')}</span>
                    </span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {reading?.referenceLists.get(version.blocks.length)?.map((ids, i) => (
          <ReferenceList key={i} ids={ids} reading={reading} />
        ))}
        {reading?.tables.get(version.blocks.length)?.map((table, i) => (
          <ArticleTable key={i} table={table} reading={reading} />
        ))}
        {reading?.figures.get(version.blocks.length)?.map((figure, i) => (
          <Illustration key={i} figure={figure} photo={photos[figure.file]} />
        ))}
      </div>

      <p className='attribution'>
        <Trans
          i18nKey='text_attribution'
          components={{ wikiLink: <a href={wikipediaRevisionUrl(article.baseline.wikipediaRevision)} /> }}
          values={{ revision: article.baseline.wikipediaRevision }}
        />{' '}
        {!article.live && t('this_example_includes_the_lead_and_opening')}
      </p>
    </article>
  );
}

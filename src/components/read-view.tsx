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
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

export const possessive = (name: string) => (name.endsWith('s') ? `${name}’` : `${name}’s`);

function differingHere(notes: Gloss[], groupName: (id: GroupId) => string) {
  const versions = notes.flatMap((gloss) => gloss.versions);
  return versions.length === 1 ? `${versionLabel(versions[0], groupName)} differs` : `${versions.length} versions differ`;
}

export function ReadView({ article, version, group, onEdit }: { article: Article; version: Version; group: GroupId; onEdit: (passage: Passage) => void }) {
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
      {selection ? 'See this change' : differing === 1 ? 'Show the difference' : `Show first of ${differing} differences`}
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
          {choosing ? 'Cancel selection' : 'Write a version'}
        </button>
        {!article.live && <Link to={path + '?full=1&v=baseline'}>Read full Wikipedia article</Link>}
        {article.live && Object.hasOwn(curatedArticles, article.title) && <Link to={path + '?v=baseline'}>View example editions</Link>}
      </div>
      {choosing && (
        <p className='choose-note' role='status'>
          Choose a paragraph to rewrite. You’ll be able to preview and cite your change before sharing.
        </p>
      )}
      {guide && !choosing && (
        <Link to={'/discover/' + guide.slug} className='article-question'>
          {guide.question}
        </Link>
      )}
      {article.live && writer === 'import' ? (
        <p className='live-credit' id='reading-byline'>
          From <a href={wikipediaRevisionUrl(article.baseline.wikipediaRevision)}>English Wikipedia</a>
          {showDifference}
        </p>
      ) : (
        <div className='byline' style={{ '--pigment': groups[version.groups[0]].pigment } as CSSProperties}>
          <Stripes ids={version.groups} />
          <div>
            <p id='reading-byline' className='byline-who'>
              {version.groups[0] === 'baseline' ? 'The Wikipedia baseline' : `The version published by ${versionLabel(version, groupName)}`}
            </p>
            <p className='byline-detail'>
              {selection && <>Signed selection of a passage by {selection.passage.edits.at(-1)!.author}. </>}
              {writer === 'edition' && 'Verified against the Planetary Desk signing key. '}
              {writer === 'guide' && 'AI-assisted opening with sources. The rest is from Wikipedia. '}
              {(writer === 'ai' || writer === 'people') && 'Example edition. '}
              {writer === 'import' &&
                (article.live ? 'Loaded from Wikipedia just now. ' : `Imported from Wikipedia on ${formatDate(`${article.baseline.snapshotAt}T00:00:00Z`)}. `)}
              {!selection && others.length > 0 && !differing && 'Other versions use the same text.'}
              {showDifference}
            </p>
          </div>
        </div>
      )}

      {reading && (reading.sections.size > 0 || reading.facts.length > 0) && (
        <div className='reading-index'>
          {reading.sections.size > 0 && (
            <details className={others.length ? 'article-contents' : 'mobile-contents'}>
              <summary>Contents</summary>
              <nav aria-label='Article contents'>
                {[...reading.sections].map(([id, index]) => (
                  <button key={id} type='button' className='section-link' onClick={() => jumpTo(index)}>
                    {reading.blocks[index].text}
                  </button>
                ))}
              </nav>
            </details>
          )}
          {reading.facts.length > 0 && (
            <details>
              <summary>Quick facts</summary>
              <dl>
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
          )}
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
                      <BlockText block={block} />
                      <small>This paragraph is too long to share in a link.</small>
                    </>
                  )
                ) : reading && block.kind === 'paragraph' && !change && parent.blocks[index].text === article.versions.at(-1)!.blocks[index]?.text ? (
                  <RichText reading={reading} runs={reading.lines[index]} />
                ) : (
                  <BlockText block={block} />
                )}
                {change && <SelectionCredit selection={change} />}
                {index === 0 && !change && parent.history[0].sources && <EditionSources sources={parent.history[0].sources} />}
                {notes && expanded && (
                  <div id={panelId} className='gloss-panel'>
                    {notes.map(({ versions, note }) => {
                      const ids = versions.flatMap((other) => other.groups);
                      const names = namesOf(ids.map(groupName));
                      return (
                        <section key={versions[0].cid} className='gloss' style={pigmentVars(version.groups[0], ids[0])} aria-label={`${names} here`}>
                          <p className='gloss-who'>
                            <Stripes ids={ids} />
                            {note.changed && note.replacedBy.length === 0
                              ? `${names} ${ids.length === 1 ? 'leaves' : 'leave'} this out.`
                              : `${names} ${ids.length === 1 ? 'reads' : 'read'}:`}
                          </p>
                          {note.changed &&
                            note.replacedBy.map((replacement, offset) => (
                              <div key={offset} className='gloss-text'>
                                <DiffBlock before={offset === 0 ? block : undefined} after={replacement} mode='gloss' />
                              </div>
                            ))}
                          {note.insertedAfter.length > 0 && (
                            <>
                              <p className='gloss-who'>{note.changed ? 'Then adds:' : `${names} ${ids.length === 1 ? 'adds' : 'add'} after this:`}</p>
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
                                Read {possessive(groups[other.groups[0]].name)} version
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
                      <span className='margin-action'>{expanded ? 'Hide' : 'Show'}</span>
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
        {group === 'baseline' ? 'This text is' : 'This version is based on'}{' '}
        <a href={wikipediaRevisionUrl(article.baseline.wikipediaRevision)}>Wikipedia revision {article.baseline.wikipediaRevision}</a>
        {article.live ? '' : ' (the lead and opening sections only, to keep the demo small)'}, available under CC BY-SA 4.0.
      </p>
    </article>
  );
}

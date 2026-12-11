import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { groups, type GroupId } from '../data/groups';
import { marginNotes, type MarginNote } from '../lib/align';
import { pathForTitle, versionFor, versionLabel, type Article, type Version } from '../lib/article';
import { wikipediaRevisionUrl } from '../lib/wikipedia';
import { EditionSources } from './edition-sources';
import { PlutoSources } from './pluto-sources';
import { BlockText, DiffBlock, formatDate, pigmentVars, Stripes } from './text';

const groupName = (id: GroupId) => groups[id].name;

// Versions that read the same at a passage are shown together.
type Gloss = { versions: Version[]; note: MarginNote };

const noteKey = (note: MarginNote) => JSON.stringify(note);

export function namesOf(ids: GroupId[]) {
  const names = ids.map(groupName);
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

export const possessive = (name: string) => (name.endsWith('s') ? `${name}’` : `${name}’s`);

function differingHere(notes: Gloss[]) {
  const versions = notes.flatMap((gloss) => gloss.versions);
  return versions.length === 1 ? `${versionLabel(versions[0], groupName)} differs` : `${versions.length} versions differ`;
}

export function ReadView({ article, version, group, follows }: { article: Article; version: Version; group: GroupId; follows: GroupId[] }) {
  const [open, setOpen] = useState<number | null>(null);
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
  const followedSame = follows.filter((id) => (versionFor(article, id) ?? article.versions.at(-1))!.cid === version.cid).length;
  const differing = glosses.size;

  return (
    <article className='reading' aria-labelledby='reading-byline'>
      <div className='byline' style={{ '--pigment': groups[version.groups[0]].pigment } as CSSProperties}>
        <Stripes ids={version.groups} />
        <div>
          <p id='reading-byline' className='byline-who'>
            {version.groups[0] === 'baseline' ? 'The Wikipedia baseline' : `The version published by ${versionLabel(version, groupName)}`}
          </p>
          <p className='byline-detail'>
            {writer === 'edition' && 'Verified against the Planetary Desk signing key. '}
            {writer === 'ai' && 'Written by an AI model and reviewed by the group’s editors. '}
            {writer === 'import' &&
              (article.live ? 'Loaded from Wikipedia just now. ' : `Imported from Wikipedia on ${formatDate(`${article.baseline.snapshotAt}T00:00:00Z`)}. `)}
            {others.length === 0
              ? 'No group has published its own version of this article, so every reader sees this text.'
              : follows.length > 0 &&
                (followedSame === 0
                  ? 'None of the groups you follow show this version. '
                  : `${followedSame} of the ${follows.length} groups you follow show this version. `)}
            {others.length > 0 &&
              (differing > 0
                ? `Other versions differ in ${differing} ${differing === 1 ? 'place' : 'places'}, marked in the margin.`
                : 'Every other version matches this one.')}
          </p>
        </div>
      </div>

      <div className='passages'>
        {version.blocks.map((block, index) => {
          const notes = glosses.get(index);
          const expanded = open === index;
          const panelId = `gloss-${index}`;
          return (
            <div key={index} className={notes ? 'passage passage-glossed' : 'passage'}>
              <div className='passage-text'>
                <BlockText block={block} />
                {index === 0 && version.history[0].sources && <EditionSources sources={version.history[0].sources} />}
                {notes && expanded && (
                  <div id={panelId} className='gloss-panel'>
                    {notes.map(({ versions, note }) => {
                      const ids = versions.flatMap((other) => other.groups);
                      const names = namesOf(ids);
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
                              <Link key={other.cid} className='gloss-link' to={`/wiki/${pathForTitle(article.title)}?v=${other.groups[0]}`}>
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
              {notes && (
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
                      {differingHere(notes)}
                      <span className='margin-action'>{expanded ? 'Hide' : 'Show'}</span>
                    </span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className='attribution'>
        {group === 'baseline' ? 'This text is' : 'This version is based on'}{' '}
        <a href={wikipediaRevisionUrl(article.baseline.wikipediaRevision)}>Wikipedia revision {article.baseline.wikipediaRevision}</a>
        {article.live ? '' : ' (the lead and opening sections only, to keep the demo small)'}, available under CC BY-SA 4.0.
      </p>
    </article>
  );
}

import { Link } from 'react-router-dom';
import { groups, type GroupId } from '../data/groups';
import { pathForTitle, type Article, type Version } from '../lib/article';
import type { Mode } from '../views/article';
import { Stripes } from './text';

const writerNote = { edition: 'Verified group edition', import: 'Imported from Wikipedia', people: 'Written by people', ai: 'AI-written, human-reviewed' } as const;

function followNote(version: Version, follows: GroupId[]) {
  if (version.groups[0] === 'baseline') return 'Everyone falls back to it.';
  const followed = version.groups.filter((id) => follows.includes(id)).length;
  if (followed === 0) return 'You don’t follow it.';
  if (version.groups.length === 1) return 'You follow it.';
  return followed === version.groups.length ? `You follow all ${followed}.` : `You follow ${followed} of ${version.groups.length}.`;
}

export function VersionRail({ article, current, group, mode, follows }: { article: Article; current: Version; group: GroupId; mode: Mode; follows: GroupId[] }) {
  const base = `/wiki/${pathForTitle(article.title)}${mode === 'read' ? '' : `/${mode}`}`;
  const sources = article.versions.reduce((total, version) => total + version.groups.length, 0);

  return (
    <aside className='rail' aria-labelledby='rail-heading'>
      <h2 id='rail-heading'>Versions</h2>
      <p className='rail-summary'>
        {article.versions.length === 1
          ? 'No group has published its own version yet. Everyone reads the baseline.'
          : `${article.versions.length} versions from ${sources} sources. Groups that accepted the same revision share a version.`}
      </p>
      <ul className='rail-list'>
        {article.versions.map((version) => {
          const selected = version.cid === current.cid;
          // Link to the selected group when it shares this version, so the URL keeps the reader's choice.
          const target = selected ? group : version.groups[0];
          return (
            <li key={version.cid}>
              <Link to={`${base}?v=${target}`} className='rail-item' aria-current={selected ? 'true' : undefined}>
                <Stripes ids={version.groups} />
                <span className='rail-item-text'>
                  {version.groups.map((id) => (
                    <span key={id} className='rail-group'>
                      {groups[id].name}
                    </span>
                  ))}
                  <span className='rail-meta'>
                    {writerNote[groups[version.groups[0]].writer]}. {followNote(version, follows)}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link to='/groups' className='rail-manage'>
        Change the groups you follow
      </Link>
    </aside>
  );
}

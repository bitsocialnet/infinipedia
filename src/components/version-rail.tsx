import { articleSource } from '../lib/wikipedia';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useCatalog } from '../lib/catalog';
import type { GroupId } from '../data/groups';
import { pathForTitle, versionFor, versionLabel, type Article, type Version } from '../lib/article';
import type { Mode } from '../views/article';
import { Stripes } from './text';
import { jumpTo } from './rich-text';

const writerNote = {
  edition: 'Signed edition',
  import: 'Wikipedia contributors',
  people: 'Example group',
  ai: 'Example group',
  guide: 'AI-assisted opening',
  publisher: 'Signed reader edition',
} as const;

function followNote(version: Version, follows: GroupId[]) {
  if (version.groups[0] === 'baseline') return 'Everyone falls back to it.';
  const followed = version.groups.filter((id) => follows.includes(id)).length;
  if (followed === 0) return 'You don’t follow it.';
  if (version.groups.length === 1) return 'You follow it.';
  return followed === version.groups.length ? `You follow all ${followed}.` : `You follow ${followed} of ${version.groups.length}.`;
}

export function VersionRail({ article, current, group, mode, follows }: { article: Article; current: Version; group: GroupId; mode: Mode; follows: GroupId[] }) {
  const groups = useCatalog();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const base = `/wiki/${pathForTitle(article.title)}${mode === 'read' ? '' : `/${mode}`}`;
  const pathFor = (version: Version) => {
    const target = version.cid === current.cid ? group : version.groups[0];
    const query = articleSource(params);
    if (mode === 'compare') {
      const from = versionFor(article, params.get('a') as GroupId) ?? versionFor(article, 'baseline')!;
      query.set('a', (from.cid === version.cid ? (article.versions.find((entry) => entry.cid !== version.cid) ?? from) : from).groups[0]);
      query.set('b', target);
    } else query.set('v', target);
    return base + '?' + query;
  };
  const sources = article.versions.reduce((total, version) => total + version.groups.length, 0);
  const reading = article.baseline.reading;
  if (reading && article.versions.length === 1 && mode === 'read') {
    return (
      <aside className='rail article-outline' aria-label='Article outline'>
        <h2>Contents</h2>
        <button className='section-link' type='button' onClick={() => window.scrollTo(0, 0)}>
          Introduction
        </button>
        {[...reading.sections].map(([id, index]) => {
          const block = reading.blocks[index];
          return (
            block.kind === 'heading' &&
            block.level === 2 && (
              <button className='section-link' key={id} type='button' onClick={() => jumpTo(index)}>
                {block.text}
              </button>
            )
          );
        })}
      </aside>
    );
  }

  return (
    <aside className={`rail rail-${mode} ${article.versions.length === 1 ? 'rail-single' : ''}`} aria-labelledby='rail-heading'>
      <h2 id='rail-heading'>Versions</h2>
      <p className='rail-summary'>
        {article.versions.length === 1
          ? 'No group has published its own version yet. Everyone reads the baseline.'
          : `${article.versions.length} versions from ${sources} sources. Groups that accepted the same revision share a version.`}
      </p>
      <label className='version-switch'>
        <span>Version</span>
        <Stripes ids={current.groups} />
        <select value={pathFor(current)} onChange={(e) => void navigate(e.target.value)}>
          {article.versions.map((version) => (
            <option key={version.cid} value={pathFor(version)}>
              {versionLabel(version, (id) => groups[id].name)}
            </option>
          ))}
        </select>
      </label>
      <ul className='rail-list'>
        {article.versions.map((version) => {
          const selected = version.cid === current.cid;
          return (
            <li key={version.cid}>
              <Link to={pathFor(version)} className='rail-item' aria-current={selected ? 'true' : undefined}>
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

import i18next from 'i18next';
import { useTranslation } from 'react-i18next';
import { articleSource } from '../lib/wikipedia';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useCatalog, versionLabel } from '../lib/catalog';
import type { GroupId } from '../data/groups';
import { pathForTitle, versionFor, type Article, type Version } from '../lib/article';
import type { Mode } from '../views/article';
import { Stripes } from './text';
import { Contents } from './contents';

const writerNote = {
  edition: () => i18next.t('signed_edition'),
  import: () => i18next.t('wikipedia_contributors'),
  people: () => i18next.t('example_group'),
  ai: () => i18next.t('example_group'),
  guide: () => i18next.t('ai_assisted_opening'),
  publisher: () => i18next.t('signed_reader_edition'),
} as const;

function followNote(version: Version, follows: GroupId[]) {
  if (version.groups[0] === 'baseline') return i18next.t('everyone_falls_back_to_it');
  const followed = version.groups.filter((id) => follows.includes(id)).length;
  if (followed === 0) return i18next.t('you_dont_follow_it');
  if (version.groups.length === 1) return i18next.t('you_follow_it');
  return followed === version.groups.length
    ? i18next.t('all_followed', { number: followed })
    : i18next.t('some_followed', { number: followed, total: version.groups.length });
}

export function VersionRail({ article, current, group, mode, follows }: { article: Article; current: Version; group: GroupId; mode: Mode; follows: GroupId[] }) {
  const { t } = useTranslation();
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
  const read = mode === 'read';
  const single = article.versions.length === 1;
  return (
    <aside className={`rail rail-${mode} ${single ? 'rail-single' : ''}`} aria-label={t('article_navigation')}>
      {read && <Contents key={current.cid} blocks={current.blocks} />}
      {(!read || !single) && (
        <div className='edition-picker'>
          <h2>
            {t('versions')} <span>{article.versions.length}</span>
          </h2>
          <p className='rail-summary'>
            {article.versions.length === 1 ? t('no_group_has_published_its_own_version') : t('version_totals', { versions: article.versions.length, sources })}
          </p>
          <label className='version-switch'>
            <span>{t('version')}</span>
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
                        {writerNote[groups[version.groups[0]].writer]()}. {followNote(version, follows)}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link to='/groups' className='rail-manage'>
            {t('change_the_groups_you_follow')}
          </Link>
        </div>
      )}
    </aside>
  );
}

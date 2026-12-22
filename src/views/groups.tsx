import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { EditionStatus } from '../components/planetary-desk';
import { planetaryTitles } from '../data/planetary-baselines';
import { curatedArticles } from '../data/articles';
import { editorialGroupIds, groups, type Group, type GroupId } from '../data/groups';
import { guides } from '../data/guides';
import { pathForTitle } from '../lib/article';
import { moveFollow, resetFollows, toggleFollow, useFollows } from '../lib/follows';
import { Stripes } from '../components/text';

const titlesBy = (id: GroupId) =>
  Object.entries(curatedArticles)
    .filter(([, article]) => article.index.some((entry) => entry.group === id))
    .map(([title]) => title);

function writerLine(group: Group) {
  if (group.writer === 'guide') return 'Included with Infinipedia · AI-assisted';
  if (group.writer === 'edition') return 'Signed editorial group · AI-assisted first issue';
  if (group.writer === 'ai') return 'Example group · AI-assisted';
  if (group.writer === 'import') return 'English Wikipedia';
  return 'Example group';
}

function GroupCard({ group, children }: { group: Group; children?: ReactNode }) {
  const titles = group.id === 'planetary' ? planetaryTitles : titlesBy(group.id);
  return (
    <li className='group-card' style={{ '--pigment': group.pigment } as CSSProperties}>
      <Stripes ids={[group.id]} />
      <div className='group-body'>
        <h3>{group.name}</h3>
        <p className='group-writer'>{writerLine(group)}</p>
        <p>{group.description}</p>
        {group.id === 'planetary' && <EditionStatus />}
        {group.id === 'guides' && (
          <p>
            <Link to='/discover'>Explore {guides.length} sourced openings</Link>
          </p>
        )}
        {titles.length > 0 && (
          <p className='group-titles'>
            Publishes its own version of{' '}
            {titles.map((title, index) => (
              <span key={title}>
                {index > 0 && ' and '}
                <Link to={`/wiki/${pathForTitle(title)}?v=${group.id}`}>{title}</Link>
              </span>
            ))}
            .
          </p>
        )}
      </div>
      {children && <div className='group-actions'>{children}</div>}
    </li>
  );
}

export function GroupsPage() {
  const follows = useFollows();
  const others = editorialGroupIds.filter((id) => !follows.includes(id));

  return (
    <div className='groups-page'>
      <title>Groups you follow – Infinipedia</title>
      <h1>Groups you follow</h1>
      <p className='groups-lede'>
        On every article you read the version of the first group in this list that publishes one. If none does, you read the Wikipedia baseline. Your choices stay in this
        browser.
      </p>

      <h2>In order of preference</h2>
      {follows.length === 0 ? (
        <p className='groups-empty'>You follow no groups, so every article shows the Wikipedia baseline. Follow a group below to read its versions.</p>
      ) : (
        <ol className='group-list'>
          {follows.map((id, index) => (
            <GroupCard key={id} group={groups[id]}>
              <button type='button' onClick={() => moveFollow(id, -1)} disabled={index === 0} aria-label={`Move ${groups[id].name} up`}>
                Move up
              </button>
              <button type='button' onClick={() => moveFollow(id, 1)} disabled={index === follows.length - 1} aria-label={`Move ${groups[id].name} down`}>
                Move down
              </button>
              <button type='button' onClick={() => toggleFollow(id)} aria-label={`Unfollow ${groups[id].name}`}>
                Unfollow
              </button>
            </GroupCard>
          ))}
        </ol>
      )}
      <ul className='group-list group-list-fallback'>
        <GroupCard group={groups.baseline}>
          <p className='group-fixed'>Always last</p>
        </GroupCard>
      </ul>

      {others.length > 0 && (
        <>
          <h2>Other groups</h2>
          <ul className='group-list'>
            {others.map((id) => (
              <GroupCard key={id} group={groups[id]}>
                <button type='button' className='button-primary' onClick={() => toggleFollow(id)} aria-label={`Follow ${groups[id].name}`}>
                  Follow
                </button>
              </GroupCard>
            ))}
          </ul>
        </>
      )}

      <button type='button' className='text-button' onClick={resetFollows}>
        Reset to the default list
      </button>
    </div>
  );
}

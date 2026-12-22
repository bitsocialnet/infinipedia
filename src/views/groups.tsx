import { useState, type CSSProperties, type ReactNode } from 'react';
import { useCatalog } from '../lib/catalog';
import { checkIssue, removeIssue, useIssues, useIssueStatus, type Installed } from '../lib/issue-store';
import { Link } from 'react-router-dom';
import { EditionStatus } from '../components/planetary-desk';
import { planetaryTitles } from '../data/planetary-baselines';
import { curatedArticles } from '../data/articles';
import { editorialGroupIds, type Group, type GroupId } from '../data/groups';
import { guides } from '../data/guides';
import { pathForTitle } from '../lib/article';
import { moveFollow, resetFollows, toggleFollow, useFollows } from '../lib/follows';
import { Stripes } from '../components/text';

const titlesBy = (id: GroupId) =>
  Object.entries(curatedArticles)
    .filter(([, article]) => article.index.some((entry) => entry.group === id))
    .map(([title]) => title);

function writerLine(group: Group) {
  if (group.writer === 'publisher') return 'Signed reader edition';
  if (group.writer === 'guide') return 'Included with Infinipedia · AI-assisted';
  if (group.writer === 'edition') return 'Signed editorial group · AI-assisted first issue';
  if (group.writer === 'ai') return 'Example group · AI-assisted';
  if (group.writer === 'import') return 'English Wikipedia';
  return 'Example group';
}

function SavedIssue({ entry }: { entry: Installed }) {
  const { issue, mine } = entry;
  const status = useIssueStatus(issue.id);
  const following = useFollows().includes(issue.id);
  const [failed, setFailed] = useState(false);
  const { index } = issue;
  return (
    <div className='edition-status'>
      <p>
        <Link to={'/edition/' + issue.token}>
          Issue {index.earlier.length + 1} · {issue.selections.length === 1 ? '1 article' : issue.selections.length + ' articles'}
        </Link>{' '}
        · Key {index.publicKey.slice(0, 8)}…
      </p>
      {mine ? (
        <Link to='/publish'>Prepare next issue</Link>
      ) : index.feed ? (
        <>
          <p>
            {following ? 'Checks for updates at' : 'Following will check for updates at'}{' '}
            <a rel='noreferrer' href={index.feed}>
              {index.feed}
            </a>
          </p>
          {following && (
            <>
              <p role='status'>
                {status === 'current' && 'This is the latest issue at the update address.'}
                {status === 'checking' && 'Checking for updates…'}
                {status === 'updated' && 'Updated to a new signed issue.'}
                {status === 'unavailable' && 'Update unavailable or unverified. Keeping the last verified issue.'}
              </p>
              <button type='button' className='text-button' disabled={status === 'checking'} onClick={() => void checkIssue(issue, true)}>
                Check for new issue
              </button>
            </>
          )}
        </>
      ) : (
        <p>Open a new link from this publisher to update your copy.</p>
      )}
      {!following && !mine && (
        <p>
          <button
            type='button'
            className='text-button'
            onClick={() => {
              if (window.confirm('Remove saved issues of ' + index.name + ' from this browser? Existing links still work.'))
                void removeIssue(issue.id).catch(() => setFailed(true));
            }}
          >
            Remove saved issues
          </button>
        </p>
      )}
      {failed && <p role='alert'>Could not remove these issues. Try again.</p>}
    </div>
  );
}

function GroupCard({ group, children }: { group: Group; children?: ReactNode }) {
  const saved = useIssues().entries.find((entry) => entry.issue.id === group.id);
  const titles = group.id === 'planetary' ? planetaryTitles : titlesBy(group.id);
  return (
    <li className='group-card' style={{ '--pigment': group.pigment } as CSSProperties}>
      <Stripes ids={[group.id]} />
      <div className='group-body'>
        <h3>{group.name}</h3>
        <p className='group-writer'>{writerLine(group)}</p>
        <p>{group.description}</p>
        {group.id === 'planetary' && <EditionStatus />}
        {saved && <SavedIssue entry={saved} />}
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
  const groups = useCatalog();
  const { ready, error, entries } = useIssues();
  const follows = useFollows().filter((id) => groups[id]);
  const others = [...entries.map((e) => e.issue.id), ...editorialGroupIds].filter((id) => !follows.includes(id));

  return (
    <div className='groups-page'>
      <title>Groups you follow – Infinipedia</title>
      <h1>Groups you follow</h1>
      <p className='groups-lede'>
        On every article you read the version of the first group in this list that publishes one. If none does, you read the Wikipedia baseline. Your choices stay in this
        browser.
      </p>

      <p>
        <Link to='/publish'>{entries.some((entry) => entry.mine) ? 'Prepare your next issue' : 'Create an edition'}</Link>
      </p>
      {!ready && <p role='status'>Checking saved editions…</p>}
      {!!error && <p role='alert'>{error}</p>}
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

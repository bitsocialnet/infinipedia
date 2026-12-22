import { Link, useParams, useSearchParams } from 'react-router-dom';
import { guides } from '../data/guides';
import { pathForTitle } from '../lib/article';
import { toggleFollow, useFollows } from '../lib/follows';
import { CopyPage, QuestionList, RandomQuestion, TwoReadings } from '../components/guide';

const subjects = Array.from(new Set(guides.map((guide) => guide.topic))).sort();
const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

export function DiscoverPage() {
  const [params, setParams] = useSearchParams();
  const current = subjects.find((subject) => subject === params.get('topic')) ?? 'All';
  const query = params.get('q') ?? '';
  const matches = guides.filter(
    (entry) =>
      (current === 'All' || entry.topic === current) && normalize([entry.question, entry.title, entry.angle, entry.lead].join(' ')).includes(normalize(query.trim())),
  );
  function setFilter(key: string, value: string, replace = false) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace });
  }

  return (
    <div className='discover'>
      <title>Discover – Infinipedia</title>
      <header className='discover-header'>
        <div>
          <h1>Discover</h1>
          <p>Read two answers to the same question. Check the sources, compare the wording and write your own version.</p>
        </div>
        <RandomQuestion />
      </header>
      <div className='filters'>
        <div role='group' aria-label='Subject'>
          {['All', ...subjects].map((subject) => (
            <button type='button' key={subject} aria-pressed={current === subject} onClick={() => setFilter('topic', subject === 'All' ? '' : subject)}>
              {subject}
            </button>
          ))}
        </div>
        <input type='search' aria-label='Filter questions' placeholder='Filter questions' value={query} onChange={(event) => setFilter('q', event.target.value, true)} />
      </div>
      <p className='match-count' role='status'>
        {matches.length === 1 ? '1 question' : matches.length + ' questions'}
      </p>
      {matches.length ? (
        <QuestionList entries={matches} />
      ) : (
        <div className='empty-note'>
          No matching questions.{' '}
          <button type='button' className='text-button' onClick={() => setParams({})}>
            Clear filters
          </button>
        </div>
      )}
      <p className='credit-line'>
        Infinipedia Guides · AI-assisted summaries with links to the original sources. <Link to='/groups'>About the editors</Link>
      </p>
    </div>
  );
}

export function GuidePage() {
  const { slug } = useParams();
  const guide = guides.find((entry) => entry.slug === slug);
  const following = useFollows().includes('guides');
  if (!guide)
    return (
      <div className='status'>
        <h1>Question unavailable</h1>
        <Link to='/discover'>Browse all questions</Link>
      </div>
    );
  const base = '/wiki/' + pathForTitle(guide.title);
  const related = guides.filter((other) => other !== guide && guide.topic === other.topic);
  return (
    <article className='question' key={guide.slug}>
      <title>{guide.question + ' – Infinipedia'}</title>
      <nav className='question-nav' aria-label='Related topics'>
        <span>
          <Link to='/discover'>Discover</Link> / <Link to={'/discover?topic=' + guide.topic}>{guide.topic}</Link>
        </span>
        <RandomQuestion except={guide.slug} />
      </nav>
      <h1>{guide.question}</h1>
      <p className='question-angle'>{guide.angle} · Infinipedia Guides · AI-assisted</p>
      <TwoReadings guide={guide} />
      <section className='guide-lead'>
        <h2>
          A proposed opening for <Link to={base + '?v=baseline'}>{guide.title}</Link>
        </h2>
        <p>{guide.lead}</p>
        <div className='lead-actions'>
          <Link className='fork-primary' to={base + '/compare?a=baseline&b=guides'}>
            Compare with Wikipedia
          </Link>
          <Link to={base + '?v=guides&edit=1'}>Write a version</Link>
          <CopyPage label='Copy question link' />
        </div>
      </section>
      <aside className='guide-credit'>
        <div>
          <strong>Infinipedia Guides</strong>
          <p>These are our summaries of the sources. Follow the collection to read our opening paragraphs first on {guides.length} articles.</p>
        </div>
        <button className='text-button' type='button' onClick={() => toggleFollow('guides')}>
          {following ? 'Unfollow Infinipedia Guides' : 'Follow Infinipedia Guides'}
        </button>
      </aside>
      <h2>More in {guide.topic.toLowerCase()}</h2>
      <QuestionList entries={related} />
    </article>
  );
}

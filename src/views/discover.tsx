import { useGuideLabels } from '../lib/guide-labels';
import { useTranslation, Trans } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { guides } from '../data/guides';
import { pathForTitle } from '../lib/article';
import { toggleFollow, useFollows } from '../lib/follows';
import { modelCount, modelsPath, questionPath } from '../site';
import { CopyPage, QuestionList, RandomQuestion, TwoReadings } from '../components/guide';

const subjects = Array.from(new Set(guides.map((guide) => guide.topic))).sort();
const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

export function DiscoverPage() {
  const { t } = useTranslation();
  const { questionLabel, angleLabel, topicLabel } = useGuideLabels();
  const [params, setParams] = useSearchParams();
  const current = subjects.find((subject) => subject === params.get('topic')) ?? 'All';
  const query = params.get('q') ?? '';
  const matches = guides.filter(
    (entry) =>
      (current === 'All' || entry.topic === current) &&
      normalize([questionLabel(entry), angleLabel(entry), entry.question, entry.title, entry.angle, entry.lead].join(' ')).includes(normalize(query.trim())),
  );
  function setFilter(key: string, value: string, replace = false) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    // Both controls write the same query. A keystroke immediately after a
    // topic click must see the new topic, including during a rapid paste.
    setParams(next, { replace, flushSync: true });
  }

  return (
    <div className='discover'>
      <title>{t('discover_infinipedia')}</title>
      <header className='discover-header'>
        <div>
          <h1>{t('discover')}</h1>
          <p>{t('read_two_answers_to_the_same_question')}</p>
        </div>
        <RandomQuestion />
      </header>
      <a className='models-link' href={modelsPath}>
        <strong>{t('which_ai_models_are_open_source')}</strong>
        <span>{t('which_ai_models_note', { number: modelCount })}</span>
      </a>
      <div className='filters'>
        <div role='group' aria-label={t('subject')}>
          {['All', ...subjects].map((subject) => (
            <button type='button' key={subject} aria-pressed={current === subject} onClick={() => setFilter('topic', subject === 'All' ? '' : subject)}>
              {topicLabel(subject)}
            </button>
          ))}
        </div>
        <input
          type='search'
          aria-label={t('filter_questions')}
          placeholder={t('filter_questions')}
          value={query}
          onChange={(event) => setFilter('q', event.target.value, true)}
        />
      </div>
      <p className='match-count' role='status'>
        {matches.length === 1 ? t('1_question') : t('questions_number', { number: matches.length })}
      </p>
      {matches.length ? (
        <QuestionList entries={matches} />
      ) : (
        <div className='empty-note'>
          {t('no_matching_questions')}{' '}
          <button type='button' className='text-button' onClick={() => setParams({})}>
            {t('clear_filters')}
          </button>
        </div>
      )}
      <p className='credit-line'>
        {t('infinipedia_guides_ai_assisted_summaries_with_links')} <Link to='/groups'>{t('about_the_editors')}</Link>
      </p>
    </div>
  );
}

export function GuidePage() {
  const { t } = useTranslation();
  const { questionLabel, topicLabel, angleLabel } = useGuideLabels();
  const { slug } = useParams();
  const guide = guides.find((entry) => entry.slug === slug);
  const following = useFollows().includes('guides');
  if (!guide)
    return (
      <div className='status'>
        <h1>{t('question_unavailable')}</h1>
        <Link to='/discover'>{t('browse_all_questions')}</Link>
      </div>
    );
  const base = '/wiki/' + pathForTitle(guide.title);
  const related = guides.filter((other) => other !== guide && guide.topic === other.topic);
  return (
    <article className='question' key={guide.slug}>
      <title>{questionLabel(guide) + ' – Infinipedia'}</title>
      <nav className='question-nav' aria-label={t('related_topics')}>
        <span>
          <Link to='/discover'>{t('discover')}</Link> / <Link to={'/discover?topic=' + guide.topic}>{topicLabel(guide.topic)}</Link>
        </span>
        <RandomQuestion except={guide.slug} />
      </nav>
      <h1>{questionLabel(guide)}</h1>
      <p className='question-angle'>
        {angleLabel(guide)} · Infinipedia Guides · {t('ai_assisted')}
      </p>
      <TwoReadings guide={guide} />
      <section className='guide-lead'>
        <h2>
          <Trans i18nKey='proposed_opening' components={{ articleLink: <Link to={base + '?v=baseline'}>{guide.title}</Link> }} />
        </h2>
        <p lang='en'>{guide.lead}</p>
        <div className='lead-actions'>
          <Link className='fork-primary' to={base + '/compare?a=baseline&b=guides'}>
            {t('compare_with_wikipedia')}
          </Link>
          <Link to={base + '?v=guides&edit=1'}>{t('write_a_version')}</Link>
          <CopyPage label={t('copy_question_link')} page={questionPath(guide.slug)} />
        </div>
      </section>
      <div className='guide-credit'>
        <div>
          <strong>Infinipedia Guides</strong>
          <p>{t('guides_summary', { number: guides.length })}</p>
        </div>
        <button className='text-button' type='button' onClick={() => toggleFollow('guides')}>
          {following ? t('unfollow_infinipedia_guides') : t('follow_infinipedia_guides')}
        </button>
      </div>
      <h2>{t('more_in', { topic: topicLabel(guide.topic) })}</h2>
      <QuestionList entries={related} />
    </article>
  );
}

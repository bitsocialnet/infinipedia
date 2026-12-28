import { useGuideLabels } from '../lib/guide-labels';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { guides } from '../data/guides';
import { pathForTitle } from '../lib/article';
import { modelsPath, questionPath } from '../site';
import { CopyPage, QuestionList, sidePath, TwoReadings } from '../components/guide';

const subjects = Array.from(new Set(guides.map((guide) => guide.topic))).sort();

export function DiscoverPage() {
  const { t } = useTranslation();
  const { topicLabel } = useGuideLabels();
  return (
    <div className='page browse'>
      <title>{`${t('browse')} – Infinipedia`}</title>
      <h1>{t('browse_heading')}</h1>
      <p className='lede'>{t('browse_explanation')}</p>
      <div className='subjects'>
        {subjects.map((subject) => (
          <section key={subject}>
            <h2>{topicLabel(subject)}</h2>
            <QuestionList entries={guides.filter((guide) => guide.topic === subject)} />
            {subject === 'Technology' && <a href={modelsPath}>{t('which_ai_models_are_open_source')}</a>}
          </section>
        ))}
      </div>
    </div>
  );
}

export function GuidePage() {
  const { t } = useTranslation();
  const { questionLabel, topicLabel } = useGuideLabels();
  const { slug } = useParams();
  const guide = guides.find((entry) => entry.slug === slug);
  if (!guide)
    return (
      <div className='status'>
        <h1>{t('question_unavailable')}</h1>
        <Link to='/discover'>{t('browse')}</Link>
      </div>
    );
  const [left, right] = [0, 1].map((index) => sidePath(guide, index).split('=')[1]);
  return (
    <article className='page question' key={guide.slug}>
      <title>{questionLabel(guide) + ' – Infinipedia'}</title>
      <nav className='breadcrumb'>
        <Link to='/discover'>{t('browse')}</Link>
      </nav>
      <h1>{questionLabel(guide)}</h1>
      <TwoReadings guide={guide} />
      <p className='more-links'>
        <Link to={`/wiki/${pathForTitle(guide.title)}/compare?a=${left}&b=${right}`}>{t('compare_side_by_side')}</Link>
        <CopyPage label={t('copy_link')} page={questionPath(guide.slug)} />
      </p>
      <p className='fine-print'>{t('guide_credit')}</p>
      <h2>{t('more_in', { topic: topicLabel(guide.topic) })}</h2>
      <QuestionList entries={guides.filter((other) => other !== guide && guide.topic === other.topic)} />
    </article>
  );
}

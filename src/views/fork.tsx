import { useTranslation } from 'react-i18next';
import { Link, useLoaderData, type LoaderFunctionArgs } from 'react-router-dom';
import { SignatureDetails } from '../components/signature-details';
import { pathForTitle } from '../lib/article';
import { readOldVersion } from '../lib/fork';

export async function loadFork({ params }: LoaderFunctionArgs) {
  const title = (params.title ?? '').replaceAll('_', ' ');
  return { title, version: await readOldVersion(params.token ?? '', params.parent ?? '').catch(() => null) };
}

export function ForkPage() {
  const { t } = useTranslation();
  const { title, version } = useLoaderData<typeof loadFork>();
  if (!version)
    return (
      <section className='status'>
        <title>Infinipedia</title>
        <h1>{t('this_edit_could_not_be_verified')}</h1>
        <p>{t('ask_the_sender_for_the_complete_link')}</p>
        <Link to='/'>{t('back_to_search')}</Link>
      </section>
    );
  return (
    <article className='page fork-page'>
      <title>{`${title} – Infinipedia`}</title>
      <Link className='fork-back' to={'/wiki/' + pathForTitle(title)}>
        {t('open_article')}
      </Link>
      <h1>{title}</h1>
      <p className='fork-byline'>
        <strong>{t('point_of_view_by', { author: version.author })}</strong>
      </p>
      <p className='fork-wording'>{version.wording}</p>
      <p className='fork-source'>
        {t('source')}{' '}
        <a href={version.source} rel='ugc noreferrer'>
          {version.source}
        </a>
      </p>
      <SignatureDetails summary={t('technical_details')} description={t('this_browser_verified_the_edit_and_display')} publicKey={version.publicKey} />
      <p>{t('older_link_format')}</p>
    </article>
  );
}

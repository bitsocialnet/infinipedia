import checks from '../../src/data/source-checks.json' with { type: 'json' };
import { guides, type Guide } from '../../src/data/guides.ts';
import { models } from '../../src/data/models.ts';
import { questionPath } from '../../src/site.ts';
import { sourceLink, type Source } from '../../src/lib/source-text.ts';
import { html } from './html.ts';
import type { Page } from './layout.ts';

export const articlePath = (title: string) => '#/wiki/' + encodeURIComponent(title.replaceAll(' ', '_'));
export const longDate = (day: string) => new Date(day + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const checkedOn = ({ url, passage }: Source) => (checks as Record<string, string>)[url + ' ' + passage];

export function citation(source: Source) {
  const day = checkedOn(source);
  const note = day ? `Passage found in this source on ${longDate(day)}` : source.passage && 'This source blocks automatic checks. Open it to confirm.';
  return html`<p class="source-line">
    <a href="${sourceLink(source)}" rel="noreferrer">${source.label}</a>
    ${note && html`<small>${note}</small>`}
  </p>`;
}

export const questionLinks = (entries: { slug: string; question: string; topic: string }[], root: string) =>
  html`<ul class="question-list">
    ${entries.map(
      ({ slug, question, topic }) =>
        html`<li>
          <a href="${root}${questionPath(slug)}"><span>${question}</span><small>${topic}</small></a>
        </li>`,
    )}
  </ul>`;

export const howMade = (root: string) =>
  html`<section class="how-made">
    <h2>How this page was made</h2>
    <p>
      It was drafted with AI assistance for Infinipedia Guides, our own collection. A script confirmed that each linked phrase is in its source. No named editor has
      reviewed the summary yet, so open the sources before you rely on it. Nobody cited here wrote or endorsed this page. <a href="${root}about/">Our editorial rules</a>
    </p>
  </section>`;

function guidePage(guide: Guide): Page {
  const root = '../../';
  const article = root + articlePath(guide.title);
  const related = guides.filter((other) => other !== guide && other.topic === guide.topic);
  return {
    path: questionPath(guide.slug),
    title: guide.question,
    description: guide.lead,
    card: { file: guide.slug, heading: guide.question, answers: guide.sides.map(({ heading, source }) => ({ text: heading, note: source.label })) },
    body: html`<article class="question question-page">
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${root}q/">Questions</a> / ${guide.topic}</nav>
      <h1>${guide.question}</h1>
      <p class="question-answer">${guide.lead}</p>
      <div class="two-readings">
        ${guide.sides.map(
          (side) =>
            html`<section>
              <h2>${side.heading}</h2>
              <p>${side.body}</p>
              ${citation(side.source)}
            </section>`,
        )}
      </div>
      <section class="guide-lead">
        <h2>Disagree, or know a better source?</h2>
        <p>Rewrite the opening of ${guide.title}, cite your source and send the result as a signed link. You don’t need an account.</p>
        <div class="lead-actions">
          <a class="fork-primary" href="${article}?v=baseline&edit=1&full=1">Write your version</a>
          <a href="${article}/compare?a=baseline&b=guides&full=1">Compare our opening with Wikipedia’s</a>
          <button type="button" class="text-button" data-copy hidden>Copy link to this page</button>
        </div>
      </section>
      ${howMade(root)}
      <h2>More about ${guide.topic.toLowerCase()}</h2>
      ${questionLinks(
        related.map((other) => ({ ...other, topic: other.angle })),
        root,
      )}
    </article>`,
  };
}

export const guidePages = () => guides.map(guidePage);

export function indexPage(): Page {
  const topics = [...new Set(guides.map((guide) => guide.topic))].sort();
  return {
    path: 'q/',
    title: 'Questions with more than one answer',
    description: `${guides.length} questions where informed people give different answers. Each page shows both readings, why they differ and the sources behind them.`,
    card: {
      file: 'questions',
      heading: 'Questions with more than one answer',
      answers: [{ text: 'Both readings' }, { text: 'Why they differ' }, { text: 'The sources' }],
    },
    body: html`<div class="question question-page">
      <h1>Questions with more than one answer</h1>
      <p class="question-answer">Both readings, why they differ, and the sources behind them.</p>
      <a class="models-link" href="../q/open-source-ai/">
        <strong>Which AI models are open source?</strong>
        <span>Pick a definition and see which of ${models.length} models still count.</span>
      </a>
      ${topics.map(
        (topic) =>
          html`<section class="question-topic">
            <h2>${topic}</h2>
            ${questionLinks(
              guides.filter((guide) => guide.topic === topic).map((guide) => ({ ...guide, topic: guide.angle })),
              '../',
            )}
          </section>`,
      )}
      ${howMade('../')}
    </div>`,
  };
}

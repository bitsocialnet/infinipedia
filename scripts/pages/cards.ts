import { createHash } from 'node:crypto';
import { html } from './html.ts';
import type { Page } from './layout.ts';

// One preview image per page, drawn in the site's own type and colors. The hash of this markup is stored with the
// images, so a test can tell when a question changed after its image was made.
export const cardMarkup = ({ card }: Page) =>
  html`<main>
    <p class="mark">infinipedia</p>
    <h1 class="${card.heading.length > 44 ? 'long' : ''}">${card.heading}</h1>
    <ol>
      ${card.answers.map(({ text, note }, index) => html`<li class="answer-${index}">${text}${note && html`<small>${note}</small>`}</li>`)}
    </ol>
  </main>`.text.replace(/\n\s+/g, '');

export const cardHash = (page: Page) => createHash('sha256').update(cardMarkup(page)).digest('hex').slice(0, 16);
export const cardAlt = ({ card }: Page) => [card.heading, ...card.answers.map(({ text, note }) => (note ? `${text}: ${note}` : text))].join(' ') + '';

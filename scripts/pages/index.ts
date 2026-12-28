import type { Page } from './layout.ts';
import { aboutPage } from './about.ts';
import { html } from './html.ts';
import { modelPages } from './models.ts';
import { guidePages, indexPage } from './questions.ts';

let pages: Page[] | undefined;
// index.html is the reader itself. Only its preview image is drawn here.
export const readerCard: Page = {
  path: '',
  title: 'Infinipedia',
  description: '',
  card: {
    file: 'infinipedia',
    heading: 'Read Wikipedia. Follow the editors you trust.',
    answers: [{ text: 'See where versions differ' }, { text: 'Check each source' }, { text: 'Publish your own' }],
  },
  body: html``,
};

export const sitePages = () => (pages ??= [aboutPage(), indexPage(), ...modelPages(), ...guidePages()]);

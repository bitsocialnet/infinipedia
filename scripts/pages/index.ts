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
    heading: 'The free encyclopedia with infinite points of view',
    answers: [{ text: 'Read any article' }, { text: 'Switch point of view' }, { text: 'Add your own' }],
  },
  body: html``,
};

export const sitePages = () => (pages ??= [aboutPage(), indexPage(), ...modelPages(), ...guidePages()]);

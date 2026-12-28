import type { Plugin } from 'vite';
import { siteOrigin } from '../../src/site.ts';
import { sitePages } from './index.ts';
import { renderPage, type Assets } from './layout.ts';

// Writes the question pages beside the reader with the reader's own stylesheet and logo.
export function questionPages(): Plugin {
  return {
    name: 'infinipedia:question-pages',
    enforce: 'post',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = new URL(request.url ?? '/', 'http://localhost').pathname.slice(1);
        const page = path && sitePages().find((entry) => entry.path === path || entry.path === path + '/');
        if (!page) return next();
        response.setHeader('content-type', 'text/html; charset=utf-8');
        response.end(renderPage(page, { styles: ['src/static.css'], logo: 'src/assets/logo.svg' }));
      });
    },
    generateBundle(_, bundle) {
      const files = Object.values(bundle);
      const asset = (name: string) => files.find((file) => file.type === 'asset' && file.names.some((entry) => entry.endsWith(name)))?.fileName;
      const entry = files.find((file) => file.type === 'chunk' && file.isEntry);
      const styles = entry?.type === 'chunk' ? [...(entry.viteMetadata?.importedCss ?? [])] : [];
      const logo = asset('logo.svg');
      if (!styles.length || !logo) throw new Error('The question pages could not find the stylesheet or logo in the build.');
      const assets: Assets = { styles, logo };
      const pages = sitePages();
      for (const page of pages) this.emitFile({ type: 'asset', fileName: page.path + 'index.html', source: renderPage(page, assets) });
      const addresses = ['', ...pages.map((page) => page.path)];
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${addresses.map((path) => `<url><loc>${siteOrigin}/${path}</loc></url>`).join('\n')}\n</urlset>\n`,
      });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nSitemap: ${siteOrigin}/sitemap.xml\n` });
    },
  };
}

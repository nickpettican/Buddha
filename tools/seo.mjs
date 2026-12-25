// Vite plugin. Search engines read addresses and HTML, not localStorage, so the build writes
// each page out once per language and vehicle (/es/sravaka/deeds.html), with its own head tags
// and its text for readers without JavaScript, then lists them all in sitemap.xml.
import { readFileSync } from 'node:fs';
import { LANGS, t } from '../src/js/lang.js';
import { MODES, address, pageTitle } from '../src/js/mode.js';

const SITE = 'https://seeingthebuddha.com';
const IMAGE = `${SITE}/img/og.jpg`; // buddha.jpg, widened to the 1200×630 of sharing cards

// As in content.js: a missing translation falls back to English.
function load(lang, rel) {
  const read = (l) => JSON.parse(readFileSync(`public/content/${l}/${rel}.json`, 'utf8'));
  try { return read(lang); } catch (e) { if (e.code !== 'ENOENT') throw e; return read('en'); }
}

function loadPage(page, lang, mode) {
  const data = load(lang, `${mode}/${page === 'index' ? 'landing' : page}`);
  if (page !== 'marks') return data;
  const base = load(lang, 'shared/marks-base');
  const merge = (group) => base[group].map((m) => ({ ...m, ...data[group]?.[m.n] }));
  return { title: t('title.marks', null, lang), ...data, major: merge('major'), minor: merge('minor') };
}

// Content JSON as plain HTML. Restricted passages give their name only.
const NOT_PROSE = ['anchor', 'art', 'camera', 'door', 'explore', 'href', 'image', 'links', 'map', 'mode', 'next', 'origin', 'page', 'type', 'url'];
const NAMES = ['heading', 'name'];
function prose(v, key) {
  if (typeof v === 'string') {
    const tag = key === 'title' ? 'h1' : NAMES.includes(key) ? 'h2' : 'p';
    return `<${tag}>${v}</${tag}>`;
  }
  if (Array.isArray(v)) return v.map((x) => prose(x, key)).join('\n');
  if (!v || typeof v !== 'object') return '';
  return Object.entries(v)
    .filter(([k]) => (v.restricted ? NAMES.includes(k) : !NOT_PROSE.includes(k)))
    .map(([k, x]) => prose(x, k)).join('\n');
}

const attr = (s) => s.replace(/<[^>]+>/g, '').replace(/&(?!#?\w+;)/g, '&amp;').replace(/"/g, '&quot;');

function render(html, page, lang, mode, pages) {
  const data = loadPage(page, lang, mode);
  const url = SITE + address(page, lang, mode);
  const title = attr(pageTitle(page, lang, mode));
  const description = attr(page === 'index'
    ? `${t('siteDescription', null, lang)} ${data.subtitle}`
    : data.intro || data.unavailable);

  const head = `<title>${title}</title>
  <meta name="description" content="${description}" />
  ${data.unavailable ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${url}" />
  ${LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${address(page, l, mode)}" />`).join('\n  ')}
  <link rel="alternate" hreflang="x-default" href="${SITE}${address(page, 'en', mode)}" />`}
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${t('siteTitle', null, lang)}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="${IMAGE}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${t('ogImageAlt', null, lang)}" />
  <meta name="twitter:card" content="summary_large_image" />${page === 'index' && lang === 'en' && mode === 'mahayana' ? `
  <script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'WebSite', name: t('siteTitle', null, lang), url: `${SITE}/`,
  })}</script>` : ''}`;

  const links = [
    ...pages.map((p) => [address(p, lang, mode), t(`nav.${p}`, null, lang)]),
    ...Object.keys(MODES).map((m) => [address(page, lang, m), MODES[m].label]),
  ].map(([href, label]) => `<a href="${href}">${label}</a>`).join(' · ');

  const out = html
    .replace(/<html [^>]*>/, `<html lang="${lang}" data-mode="${mode}">`)
    .replace(/<title>.*<\/title>/, () => head)
    .replace(/<body[^>]*>/, (body) => `${body}\n<noscript><div class="page"><nav>${links}</nav>\n${prose(data)}</div></noscript>`);
  return { out, url: data.unavailable ? null : url };
}

export default function seo() {
  return {
    name: 'seo',
    // The dev server has one file per page: drop the language and vehicle from the address.
    configureServer(server) {
      const dirs = new RegExp(`^(/(${[...LANGS, ...Object.keys(MODES)].join('|')}))+(?=/)`);
      server.middlewares.use((req, _res, next) => { req.url = req.url.replace(dirs, ''); next(); });
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const pages = Object.keys(bundle).filter((f) => f.endsWith('.html')).map((f) => f.replace('.html', ''));
        const sources = Object.fromEntries(pages.map((p) => [p, String(bundle[`${p}.html`].source)]));
        const urls = [];
        for (const page of pages) for (const lang of LANGS) for (const mode of Object.keys(MODES)) {
          const { out, url } = render(sources[page], page, lang, mode, pages);
          // Addresses may leave out English or Mahāyāna (/, /deeds.html, /es/, /sravaka/deeds.html).
          // They hold the same page, whose canonical is the full address.
          for (const l of lang === 'en' ? [lang, ''] : [lang]) for (const m of mode === 'mahayana' ? [mode, ''] : [mode]) {
            const fileName = address(page, l, m).slice(1).replace(/(^|\/)$/, '$1index.html');
            if (bundle[fileName]) bundle[fileName].source = out;
            else this.emitFile({ type: 'asset', fileName, source: out });
          }
          if (url) urls.push(url);
        }
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>
` });
        this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n` });
      },
    },
  };
}

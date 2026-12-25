// Run after a build: node tools/check-seo.mjs. Every address in the sitemap must have a file whose
// canonical is itself and whose translations point back, and no restricted passage may leak into the HTML.
// Addresses that leave out English or Mahāyāna (/deeds.html) must hold that same page.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LANGS } from '../src/js/lang.js';
import { MODES } from '../src/js/mode.js';

const file = (url) => `dist${new URL(url).pathname.replace(/\/$/, '/index.html')}`;
const read = (url) => readFileSync(file(url), 'utf8');
const alternates = (html) => [...html.matchAll(/hreflang="(\w\w)" href="([^"]+)"/g)].map((m) => m[2]);

const urls = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>(.+?)<\/loc>/g)].map((m) => m[1]);
assert(urls.length > 0 && new Set(urls).size === urls.length);
const titles = new Set();
for (const url of urls) {
  assert(existsSync(file(url)), `no file for ${url}`);
  const html = read(url);
  assert.equal(html.match(/rel="canonical" href="([^"]+)"/)?.[1], url);
  assert(existsSync(file(html.match(/og:image" content="([^"]+)"/)[1])), `sharing image of ${url}`);
  assert.match(html, /<meta name="description" content="[^"]{50,}"/, `description of ${url}`);
  assert(alternates(html).includes(url), `${url} does not list itself`);
  for (const alt of alternates(html)) assert(alternates(read(alt)).includes(url), `${alt} does not point back to ${url}`);
  titles.add(html.match(/<title>(.+)<\/title>/)[1]);

  const parts = new URL(url).pathname.split('/');
  const lang = parts.find((s) => LANGS.includes(s));
  const mode = parts.find((s) => s in MODES);
  assert(lang && mode, `no language or vehicle in ${url}`);
  for (const short of [url.replace('/en/', '/'), url.replace('/mahayana/', '/'), url.replace('/en/', '/').replace('/mahayana/', '/')]) {
    assert.equal(read(short), html, `${short} differs from ${url}`);
  }
  const page = parts.at(-1).replace('.html', '') || 'index';
  if (page === 'marks') continue;
  const data = readFileSync(`public/content/${lang}/${mode}/${page === 'index' ? 'landing' : page}.json`, 'utf8');
  JSON.parse(data, (_k, v) => {
    if (v?.restricted) for (const text of [v.description, v.body].flat().filter(Boolean)) {
      assert(!html.includes(text), `restricted passage in ${url}: ${v.name || v.heading}`);
    }
    return v;
  });
}
assert.equal(titles.size, urls.length, 'titles repeat');
console.log(`${urls.length} addresses fine`);

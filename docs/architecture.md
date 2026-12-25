# Architecture

Vite 8 (rolldown) multi-page app. Vanilla JS ES modules under `src/js/`, one
stylesheet at `src/styles/main.css`, static assets and content under `public/`.
No framework, no state library, no bund-time content step.

## Build & run

```sh
npm run dev      # vite dev server (default http://localhost:5173)
npm run build    # production build to dist/
npm run preview  # serve the built dist/
```

Every `.html` page is declared as a separate rollup input in `vite.config.js`.
Adding a page means adding both the `.html` file and an entry there.

## Page → entry-point map

Each HTML page loads exactly one JS module (a `<script type="module" src=…>`):

| Page | Module | Role |
|------|--------|------|
| `index.html` | `src/js/landing.js` | 3D Buddha under the Bodhi tree; scroll drives the camera through narrative panels, some ending in a link to another page; closes with every page in an arc around him |
| `marks.html` | `src/js/marks-page.js` | 32 major marks / 80 minor signs; the camera flies to each on the model |
| `deeds.html` | `src/js/pages.js` | the twelve deeds (timeline) |
| `teachings.html` | `src/js/pages.js` | doctrine, with inherited-foundation layers; line drawings from `public/drawings.svg` (made by `tools/drawings.py`) |
| `tripitaka.html` | `src/js/pages.js` | the canon, stacked baskets; basket drawings from the same file |
| `travels.html` | `src/js/pages.js` | where the teaching travelled, by place; line maps from `public/outlines.svg` (made by `tools/outlines.py`) |
| `kayas.html` | `src/js/pages.js` | the kāya bodies |

`pages.js` is one shared renderer for the five flat content pages. It reads
`main.dataset.page` (set as `data-page="deeds"` etc. on the page's `<main class="page">`)
and dispatches to `RENDERERS[page]`.

## Module dependency map

```
mode.js  ── header chrome, getMode/setMode, initChrome        (imported first, every page)
 └─ lang.js  ── getLang/inPath/t(), STRINGS, LANGS, LANG_NAMES
content.js ── loadContent/loadShared/text (lang-aware fetch)   → uses mode.js + lang.js
tantra.js  ── veil()/initTantraGate() restricted-content gate  → uses lang.js
consent.js ── initConsent() cookie notice + Google Analytics  → uses lang.js, called by initChrome()
viewer.js  ── createViewer() three.js scene + camera           → uses mode.js
landing.js, marks-page.js, pages.js  ── page controllers       → use all of the above
```

## The mode (yana) system — `src/js/mode.js`

- `MODES` — the three modes with `label` (full Sanskrit) and `short` names.
- `getMode()` reads the address (`/en/sravaka/…`), then `localStorage.yana`, defaulting to `mahayana` if unset/invalid.
- `setMode(mode)` runs the transition: shows the `.mode-veil` overlay, writes
  `localStorage.yana`, sets `data-mode` on `<html>`, updates the address and title, re-syncs the header, then
  dispatches a `modechange` CustomEvent. Pages listen for it and re-render. **No navigation, no reload.**
- `syncHeader()` reflects the active mode onto the yana-wheel buttons
  (`aria-pressed`) and hides the Kāyas nav link in Śrāvaka mode (that doctrine is
  Mahāyāna/Vajrayāna only — `.nav-hidden`).

### The injected header — `initChrome()`

Every page module calls `initChrome()` once at the top, before its own render.
It builds and prepends the `<header class="site-header">` containing:

- the site title (via `t('siteTitle')`),
- the hamburger toggle (mobile),
- the nav (`NAV` array of `[href, t-key]`),
- the **yana wheel** (mode switcher — "the spine of the site"),
- the **language picker** (`.lang-select` dropdown — see [i18n.md](i18n.md)),

plus the `.mode-veil` transition overlay. It also sets `data-mode` and
`document.documentElement.lang`. Because the header is built from `t()` strings
at load, a language change has to reload to rebuild it.

## Per-page render flow

The three controllers share one shape:

1. `initChrome()`.
2. Load shared data. The 3D scene, where there is one, loads after the text and is optional.
3. Define `render()` (or `loadOverlay()` for marks) that fetches the current
   mode's JSON via `loadContent(page)` and writes `innerHTML`.
4. `window.addEventListener('modechange', render)` then `await render()` once.

After any render that may contain restricted passages, call
`initTantraGate(root)` to wire the veils (see [content-schema.md](content-schema.md)).

## Addresses and search engines — `tools/seo.mjs`

Search engines read addresses and HTML, not localStorage, and have no WebGL. A Vite
plugin therefore writes each page out once per language and mode, 42 in all:
`/en/mahayana/deeds.html`, `/es/mahayana/deeds.html`, `/en/sravaka/deeds.html`…
Addresses that leave out English or Mahāyāna (`/`, `/deeds.html`, `/es/deeds.html`,
`/sravaka/deeds.html`) are copies of the same page with the full address as canonical; in
the browser the missing part is the reader's last choice.
Each has its own title, description, canonical, `hreflang` and sharing tags, plus the
page's text in a `<noscript>` (restricted passages give their name only). It also writes
`sitemap.xml` and `robots.txt`. The Śrāvaka kāyas page is `noindex` and left out of the
sitemap, since it only says that the doctrine is not taught there.

`address()` and `pageTitle()` in `mode.js` are shared by the browser and the build. The
site's domain is the `SITE` constant in `tools/seo.mjs`. After a build,
`node tools/check-seo.mjs` checks the lot.

## Cross-page navigation buttons

Content JSON can carry a `next` object and teachings render inherited-foundation
`<details>` with a "read in full" button. Both use `.switch-mode[data-mode]`,
wired in `pages.js` to call `setMode()` — so a reader can jump vehicles from
inside the content, not just the wheel.

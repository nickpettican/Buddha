# The Awakened One

Interactive educational site on the Buddha with three complete modes — Śrāvakayāna,
Mahāyāna, Vajrayāna — each with its own visual identity and its own content, sourced
from that tradition's texts.

## Run

```sh
npm install
npm run dev       # http://localhost:5173
npm run build     # production build to dist/
```

## Structure

- `index.html` — landing: 3D Buddha under the Bodhi tree, scroll-driven camera + narrative, closing with links to every page
- `marks.html` — 32 major marks / 80 minor signs, camera flies to each on the 3D model
- `deeds.html`, `teachings.html`, `tripitaka.html`, `travels.html`, `kayas.html` — content pages
- `src/js/mode.js` — yana switcher (localStorage + `data-mode` on `<html>`)
- `tools/seo.mjs` — at build, writes each page per language and yana (`/es/sravaka/deeds.html`), with head tags, `sitemap.xml` and `robots.txt`
- `src/js/consent.js` — cookie notice; Google Analytics (via Tag Manager) loads only after "Accept"
- `src/js/viewer.js` — three.js scene, per-mode lighting, camera anchors (`ANCHORS`)
- `src/styles/main.css` — all three themes as `[data-mode]` custom-property blocks
- `public/content/{sravaka,mahayana,vajrayana}/*.json` — per-mode content;
  `public/content/shared/marks-base.json` — mark names + camera anchors
- `raw/` — source texts (not served); `raw/extracted/` are markdown conversions
- `tools/optimise-buddha.mjs` — scan → web-ready GLB (strip normals, weld, simplify, meshopt)
- `tools/snap.mjs`, `tools/snap-mark.mjs` — headless screenshot checks (need local Chrome)

## Languages

The site is bilingual (English/Spanish); the header's EN/ES button switches. Page
content lives in `public/content/{en,es}/…` (same file layout per language; a missing
Spanish file falls back to English at runtime), and interface strings live in
`src/js/lang.js`. The Spanish content was translated from the site's English and
should be reviewed by a native reader before being treated as final.

For editing translations in bulk: `npm run i18n:to-tsv` flattens each language's
content to `tools/i18n/i18n-tsv/<lang>.tsv` (only string values; numbers, booleans
and `restricted` flags never round-trip, so their types are safe), and
`npm run i18n:from-tsv` merges an edited TSV back into the JSON. These adapt the
`tools/i18n/*.ts` round-trip scripts brought over from another project.

## Content status

Content is extracted and sourced — see `EXTRACTION_NOTES.md` for decisions and editorial
flags, and `CLASSIFICATION_REFERENCE.md` for how the reference sites classify the canon.
The canon and teachings pages stack across vehicles: sections carry origin badges for the
yāna that contributed them, and later yānas show earlier frameworks as inherited layers.
Deed images live in `public/img/deeds/` (1000px JPEGs derived from `raw/img/`).

Each landing page opens with the recollection of the Buddha (Pali *itipi so* formula /
Sūtra of the Recollection of the Three Jewels); the Vajrayāna landing closes with the
108 names of Vajradhara from the STTS. Passages touching on restricted tantric subjects
are marked `"restricted": true` in the content JSON and render blurred until the reader
accepts the notice in `src/js/tantra.js` (stored under the `tantra-ok` localStorage key).
The canon's Vinaya baskets carry the three surviving ordination lineages (Theravāda,
Mūlasarvāstivāda, Dharmaguptaka), and the tantric canon notes the East Asian esoteric
transmission maintained by the Shingon school. Oral teachings by Jigme Khyentse
Rinpoche and Do Tulku Rinpoche (quotes verbatim from the `*_ESSENTIALS.md` files)
appear on the landing, deeds, teachings, canon-adjacent and kāya pages.

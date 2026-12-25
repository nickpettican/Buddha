# The Awakened One — project guide

Interactive educational site on the Buddha with **three switchable modes**
(Śrāvakayāna / Mahāyāna / Vajrayāna). The mode changes the content, the visual
theme, and the 3D stage lighting of every page. Vite 8 multi-page app, vanilla JS
ES modules, three.js the only runtime dependency.

**Deeper docs live in [`docs/`](docs/README.md)** — read the one relevant to your
task rather than reverse-engineering from source:
[architecture](docs/architecture.md) · [content schema](docs/content-schema.md) ·
[i18n](docs/i18n.md) · [3D viewer & assets](docs/3d-viewer.md).

## Run

```sh
npm run dev      # vite dev server
npm run build    # production build to dist/
```

## Page → entry-point map

Each `.html` is a Vite input (see `vite.config.js`) and loads exactly one JS module:

| Page | Module | Notes |
|------|--------|-------|
| `index.html` | `src/js/landing.js` | 3D Buddha + scroll-driven camera & narrative panels |
| `marks.html` | `src/js/marks-page.js` | 32 major / 80 minor marks; camera flies to each (click / arrows / wheel / swipe) |
| `deeds.html` `teachings.html` `tripitaka.html` `travels.html` `kayas.html` | `src/js/pages.js` | shared renderer; dispatches on `main.dataset.page` |

Shared modules: `mode.js` (yana state + injected header — imported first by every
page), `lang.js` (i18n strings + `t()`), `content.js` (lang-aware JSON fetch),
`tantra.js` (restricted-content gate), `consent.js` (cookie notice; loads Google Analytics
only after "Accept", localStorage `cookies`), `viewer.js` (three.js scene + camera).

## Mode / theme system (`src/js/mode.js`)

- Active mode in `localStorage.yana` (default `mahayana`); mirrored to `data-mode`
  on `<html>`. All three themes are `[data-mode="…"]` custom-property blocks in
  `src/styles/main.css`.
- `initChrome()` injects the header (title, nav, language picker, yana wheel, the
  `.mode-veil` overlay) — every page module calls it once at the top.
- `setMode()` writes the value, sets `data-mode`, updates the address with
  `replaceState`, and fires a `modechange` CustomEvent; pages re-render on it.
  **No navigation, no reload.**
- Changing **language** *does* load a page (the picker is plain links): the
  header/content are built once at load from `t()` strings.
- **Every language and mode has its own address** (`/en/sravaka/deeds.html`), and the
  address wins over localStorage. Shorter ones (`/deeds.html`, `/sravaka/deeds.html`) still
  open, with the full address as canonical. The build writes these pages, their head tags,
  `sitemap.xml` and `robots.txt` (`tools/seo.mjs`; check a build with `node tools/check-seo.mjs`). So: links between pages stay relative, asset and
  content URLs start with `/`.
- Pages must render their text without the 3D: search engines have no WebGL.
- Kāyas nav link is hidden in Śrāvaka mode (doctrine is Mahā/Vajra only).

## Content (`public/content/{en,es}/{mode}/*.json`)

- Per mode: `landing deeds teachings tripitaka travels kayas marks .json`, plus
  `{lang}/shared/marks-base.json` (mark names + camera anchors, mode-independent —
  the per-mode `marks.json` is an overlay merged over it).
- Fetch via `loadContent(page)` / `loadShared(name)` in `content.js`. Spanish
  falls back to English at runtime if a file is missing — **es is Claude-translated,
  flagged for native review.**
- **Never fabricate.** Quotes must be verbatim from source files in the repo root
  (`*_ESSENTIALS.md`); `null` fields are deliberate (no attested source — see
  `EXTRACTION_NOTES.md`), rendered as a "pending" placeholder, not a TODO.
- Cross-vehicle stacking: canon/teachings sections carry an `origin` badge for the
  yāna that contributed them; later yānas show earlier frameworks as inherited
  layers. Set `origin` honestly — it drives the pedagogy. See
  [content-schema.md](docs/content-schema.md) for every page's JSON shape.

### Two content mechanisms to know

- **Restricted tantric passages** carry `"restricted": true` and render blurred
  behind a courtesy gate (`tantra.js`, `veil(html, s.restricted)` + native
  `<dialog>`, localStorage `tantra-ok`). Not security — a mark of respect.
- **UI strings** live in `lang.js` (flat-key `STRINGS`, `t(key, vars)` with
  `{placeholder}` substitution). `localStorage.lang` ∈ `LANGS`. The header language
  picker (`.lang-select`) iterates `LANGS`, so adding a language needs no markup.

## Editing translations in bulk

`npm run i18n:to-tsv` flattens each language to `tools/i18n/i18n-tsv/<lang>.tsv`
(**string leaves only** — numbers, booleans, `restricted` flags never round-trip,
so types are safe). Edit, then `npm run i18n:from-tsv` merges back. A row whose
key path is missing in the base JSON errors out (stale TSV). Full flow +
add-a-language steps in [i18n.md](docs/i18n.md).

## 3D assets — non-obvious gotchas

- Raw buddha scan (~115 MB, flat triangle soup) must go through
  `tools/optimise-buddha.mjs` (strip normals → weld → simplify → meshopt). Its
  front faces **+X**; `viewer.js` rotates it −90° about Y.
- The bodhi-tree GLB uses the deprecated spec/gloss PBR extension → run
  `gltf-transform metalrough` before optimising or it renders white in three.js.
- Camera anchors in `viewer.js` are bbox-height **fractions**, tuned by eye against
  this scan; the tree transform there is hand-tuned — don't revert either. Details
  in [3d-viewer.md](docs/3d-viewer.md).

## Verification

Headless screenshots via `tools/snap.mjs` / `tools/snap-mark.mjs` (need local
Chrome + a dev server on port 5199). Env: `SNAP_OUT SNAP_W SNAP_H SNAP_LANG
SNAP_MODE`. Usage: `node tools/snap.mjs index.html sravaka,mahayana 0.5`.

## Conventions

British English. Avoid AI vocabulary and em-dash overuse. Vanilla JS, no new
runtime deps without reason. Other repo docs: `README.md` (public overview),
`docs/EXTRACTION_NOTES.md` (content decisions/flags), `docs/CLASSIFICATION_REFERENCE.md`,
`TODO.md`.

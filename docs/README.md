# Developer docs

Reference for people (and agents) working on **The Awakened One**. `CLAUDE.md`
in the repo root is the one-page orientation; these files are the depth behind it.

| File | What it covers |
|------|----------------|
| [architecture.md](architecture.md) | Build setup, page→module map, the mode (yana) system, the injected header, render/event flow |
| [content-schema.md](content-schema.md) | The JSON shape of every content page, cross-vehicle stacking, the `restricted` tantra gate |
| [i18n.md](i18n.md) | UI strings, content localisation + fallback, the language picker, the TSV round-trip, adding a language |
| [3d-viewer.md](3d-viewer.md) | The three.js scene, camera anchors, landing vs marks camera behaviour, the asset pipeline and its gotchas |

## The shape of the thing

One site, **three modes** — Śrāvakayāna, Mahāyāna, Vajrayāna. The active mode is
in the address (`/en/sravaka/…`), or else in `localStorage.yana`, and mirrored to `data-mode` on `<html>`. It
drives three things at once:

1. **Theme** — each mode is a `[data-mode="…"]` block of CSS custom properties in `src/styles/main.css`.
2. **Content** — each mode has its own folder of JSON under `public/content/{lang}/{mode}/`.
3. **The 3D stage lighting** — `viewer.js` swaps light rigs per mode.

Switching mode never navigates or reloads: `setMode()` writes the value, fires a
`modechange` CustomEvent, and every page re-renders from the new mode's JSON.
Switching **language** does load a page (the picker is plain links), because
the injected header and page content are built once at load.

## Ground rules

- **Never fabricate.** Quotes are verbatim from the `*_ESSENTIALS.md` files in the
  repo root. `null` content fields are deliberate — no attested source (see
  `EXTRACTION_NOTES.md`). Don't fill them with plausible-sounding text.
- **British English**, and the house content style (see root `CLAUDE.md`): no AI
  vocabulary, restrained em-dashes.
- Vanilla JS ES modules, no framework, no build step beyond Vite. three.js is the
  only runtime dependency. Keep it that way unless there's a real reason not to.

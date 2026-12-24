# Content schema

All page content is JSON under `public/content/{lang}/{mode}/*.json`, plus
mode-independent shared files under `public/content/{lang}/shared/`. Fetched at
runtime by `content.js` — nothing is bundled. The English tree is the source of
truth; other languages mirror its structure exactly (see [i18n.md](i18n.md)).

Per mode there are seven files: `landing deeds teachings tripitaka travels kayas marks .json`.
Shared: `marks-base.json`.

## `content.js` helpers

- `loadContent(page, mode)` → fetches `{lang}/{mode}/{page}.json`, falling back to
  English if the localised file is missing. Cached per path.
- `loadShared(name)` → same, for `{lang}/shared/{name}.json`.
- `text(value, pendingLabel)` → renders a string field to a `<p>`; when the field
  is `null` it emits a muted "pending" placeholder instead of blank. **A `null`
  field is a deliberate "no attested source", not a TODO.**

## Field conventions used across pages

- `native` — the term in its source language (Pali/Sanskrit), rendered in accent italic.
- `citation` / `source` — attribution; `source` is the page-level source line, `citation` is per-item.
- `origin` — which yāna contributed a section; renders an origin badge and tints
  the left border. Drives the cross-vehicle stacking (below).
- `restricted: true` — marks a passage for the tantra gate (below).
- `system` — `{ name, url, note }`, the doctrinal framework link shown under the intro.
- `chapters` / `citation` / `links` — optional extras on teachings, canon and travels cards:
  `{ label, items: [] }` (a collapsed numbered list), a string, and `[ { label, url } ]`.
- `next` — `{ mode, label }`, a button to jump to the same page in another vehicle.

## Per-page shapes

### landing (`landing.js`)
```
{ title, subtitle, sections: [ Section, … ], explore: [ { page, art, line } ] }
```
A `Section` has `heading`, optional `eyebrow`, `citation`, and `camera` (an anchor
name — see [3d-viewer.md](3d-viewer.md)). Its body depends on `type`:

- no `type` — plain: `body` (string), optional `restricted`.
- `type: "recollection"` — liturgical: `native`, `lead`, `lines: [ … ]` (rendered as spaced lines). Used for the Buddhānussati.
- `type: "names"` — `frameBefore`, `groups: [ … ]` (numbered grid, "i / N"), `frameAfter`, `note`. Used for the 108 names of Vajradhara.

Any section can end in a doorway to another page: `door: { href, art, label }`. Two or three per yāna is enough.
An `href` can point at one card: `teachings.html#boat`, `travels.html#afghanistan`, `tripitaka.html#basket-vidyadhara`
(a card's id is its `art` or `map` id).

`explore` is the closing scene, one tile per page, placed in an arc around the Buddha in the order given. `page` gives both
the link and the name (`nav.*` in `lang.js`). The lines contain counts and places ("Thirteen places, from Swat to Japan"),
so check them when you add a card to one of those pages. Śrāvaka has no Kāyas tile.

### deeds (`pages.js` → `RENDERERS.deeds`)
```
{ title, intro, source, deeds: [ { n, name, native, description, citation, image } ], prologue?, outro? }
```
`prologue`/`outro` are `{ heading, body, citation }` notes rendered as aside
cards. `image` is a path under `public/img/deeds/`. `description` is veiled if `restricted`.

### teachings (`RENDERERS.teachings`)
```
{ title, intro, source, system, epigraph?: { text, citation }, sections: [ { heading, native, art, body: [paragraph], contents?, citation, links, restricted? } ], next? }
```
Renders the **inherited-foundation** layers first: for each earlier yāna it loads
that vehicle's teachings and shows its section headings in a collapsible
`<details>` with a "read in full" mode-switch button. Then the current vehicle's
own sections as cards.

`art` is the id of a line drawing in `public/drawings.svg`, taken from an image in the card's own text (the harp for right
effort, the setting sun for Pure Land). Draw new ones in `tools/drawings.py` and run it. `body` paragraphs come before
`contents`, so a paragraph that introduces the list goes last.

### tripitaka (`RENDERERS.tripitaka`)
```
{ title, intro, source, system, baskets: [ Basket ] }
```
A `Basket` with a `sections` array renders as a titled section (`name`, `native`,
`origin`, `description`, `sections: [ { name, native, origin, description, contents:[] } ]`).
A basket **without** `sections` is a "simple card" collected into a grid at the top.

Tibetan and Chinese catalogue numbers sit side by side: `Toh` (Tōhoku, Degé) and `T` (Taishō).
Each basket has an `art` id, its line drawing in `public/drawings.svg` (`basket-sutra`, `basket-vinaya`…).
The baskets are **duplicated** in the Mahāyāna and Vajrayāna files, so edit both (and both languages).

### travels (`RENDERERS.travels`)
```
{ title, intro, places: [ { name, native, map, description: [paragraph], contents?, citation, links } ], note: { heading, body } }
```
`description` is an array of paragraphs. `map` is the id of a line map in `public/outlines.svg`; add a place in
`tools/outlines.py` and run it to draw a new one.
Śrāvaka mode follows the Vinaya schools; the other two follow the vehicle itself.

### kayas (`RENDERERS.kayas`)
```
{ title, intro, kayas: [ { name, native, description, citation } ], note?, unavailable? }
```
`unavailable` (a string) short-circuits to a message + home link — used where the
doctrine doesn't apply. `note` is a `{ heading, body, citation }` aside.

### marks — overlay + base
Marks are two-layer. The **base** (`shared/marks-base.json`) is mode-independent:
```
{ major: [ { n, name, native, anchor } ], minor: [ … ], note: { heading, body, citation } }
```
`anchor` is the camera target on the 3D model. The per-mode **overlay**
(`{mode}/marks.json`) adds `{ intro, source, major:{ "n": {…} }, minor:{…} }`,
keyed by mark number, merged over the base at render time in `marks-page.js`
(`marks()`). So a mode can add a `meaning` or richer `description` to a mark
without restating its name or anchor.

## Cross-vehicle stacking

The canon and teachings pages are designed so each vehicle visibly builds on the
last. Sections carry an `origin` badge for the yāna that first contributed them;
later yānas render the earlier frameworks as inherited layers rather than
repeating them. When adding content, set `origin` honestly — it's load-bearing
for the pedagogy, not decoration.

## The tantra gate (restricted passages) — `src/js/tantra.js`

A courtesy gate modelled on 84000's tantra warning: esoteric passages (winds,
channels, drops, consorts) render **blurred** until the reader accepts a notice.
It is a mark of respect, **not security** — the text is in the DOM.

Mechanism:

- Content flags a passage with `"restricted": true`.
- The renderer wraps that passage's HTML: `veil(html, restricted)`. If the reader
  hasn't accepted, it returns the html inside `.tantra-veil` (blurred `.tantra-inner`
  + a "restricted — tap to read the notice" tag); otherwise it returns the html untouched.
- After rendering, the page calls `initTantraGate(root)`, which wires click/Enter/Space
  on each veil to open a native `<dialog>` notice.
- Accepting sets `localStorage['tantra-ok'] = '1'` and reveals **all** veils on the
  page. The choice persists across pages and sessions.

To restrict new content: add `restricted: true` in the JSON and make sure the
renderer wraps that field in `veil(...)` (deeds descriptions, teachings bodies and
plain landing bodies already do). All notice copy is in `lang.js` under the
`tantra*` keys, so it's translatable.

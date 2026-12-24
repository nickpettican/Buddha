# The 3D viewer & assets

The landing and marks pages share one three.js scene builder, `createViewer()`
in `src/js/viewer.js`. It loads the Buddha (and optionally the Bodhi tree),
normalises and materials them, sets up per-mode lighting, and exposes a small
camera API. It is the only three.js in the codebase.

## `createViewer(container, { withTree })`

Returns `{ scene, camera, renderer, buddha, bSize, maxDim, focus, setPose, poseFor, onFrame }`.

- **Normalisation** — the loaded scan is scaled so its height is 10 units, centred
  on the origin with feet at `y = 0`. All camera anchors are expressed relative to
  this normalised box, so they're resolution- and scan-independent.
- **Material** — the scan ships one untextured material; the viewer replaces it
  with a gilded-bronze `MeshStandardMaterial` (`color 0xc99a3e, metalness .85, roughness .38`).
- **Lighting** — `LIGHTING[mode]` defines ambient/hemisphere/key/rim lights, fog and
  tone exposure per mode, echoing the CSS theme colours. Rebuilt on `modechange`
  via `relight()`. Environment is a `RoomEnvironment` PMREM.
- **Idle drift** — the landing page adds a slow orbit so the statue never looks
  frozen (disabled under `prefers-reduced-motion`).

## Camera anchors — `ANCHORS`

A named map of points on the body, each `{ y, dist, side? }`:

- `y` — height as a **fraction of the Buddha's bounding-box height** (0 = feet, 1 = crown).
- `dist` — multiplies the model's max dimension to set how close the camera sits.
- `side` — optional lateral offset (for ears, arms).

`whole` is the landing page's closing scene: pulled back and face on, with room for the links around him. The idle drift
unwinds on the way in, so he always ends facing the visitor.

Content refers to anchors by name: landing sections via `data-camera`, marks via
each mark's `anchor` field. `poseFor(name, azimuth)` turns an anchor into a
`{ pos, target }`; `focus(name, {azimuth, duration})` tweens the live camera there;
`setPose(pos, target)` sets it instantly (used by scroll-driving).

> These anchors are **tuned by eye** against this specific scan. If you re-export
> or re-optimise the model, they will need re-checking. The `feet` anchor in
> particular sits above the kusha-grass seat deliberately; don't lower it back
> onto the seat.

## Two camera behaviours

- **Landing (`landing.js`)** — scroll-driven. One pose per narrative section
  (`computePoses()`), interpolated by scroll progress with a smoothstep between
  keyframes, plus the idle drift. The hero pose is shifted left so the statue sits
  right of the title (less shift on narrow screens, or it leaves the frame).
- **Marks (`marks-page.js`)** — discrete. Selecting a mark (click, arrow keys,
  wheel step, or vertical swipe on the stage) flies the camera to that mark's
  anchor with an alternating azimuth so consecutive marks orbit the figure. Wheel
  stepping accumulates deltas (threshold 90) with a 900 ms cooldown while the
  camera flies, so one trackpad flick counts once.

## Asset pipeline & gotchas

Models live in `public/models/` (`buddha.glb`, `bodhi_tree.glb`). Both are
pre-processed; the raw sources are under `raw/3d-model/`.

- **The Buddha scan is ~115 MB of flat-shaded triangle soup.** It must go through
  `tools/optimise-buddha.mjs` (strip normals → weld → simplify hard → re-smooth
  normals → meshopt): `node tools/optimise-buddha.mjs <src> <dst> [ratio] [error]`.
  Weld/simplify no-op unless normals are stripped first (every triangle has its own
  vertices otherwise).
- **The scan's front faces +X.** `viewer.js` rotates it −90° about Y to face the
  camera (+Z). If a re-export faces a different axis, fix the rotation there.
- **The Bodhi tree GLB uses the deprecated spec/gloss PBR extension** → it renders
  **white** in three.js. Run `gltf-transform metalrough` on it before optimising.
- The tree's placement in `viewer.js` (scale `bSize.y * 14`, sink `tBox.min.y + 22`,
  push back `maxDim * 0.85`) is hand-tuned to sit it behind and above the figure.
  Don't "clean it up" without checking the render.

## Visual verification

Headless screenshots via puppeteer-core + system Chrome (needs a dev server on
port 5199):

```sh
node tools/snap.mjs <pages> <modes> [scrollFraction]
node tools/snap-mark.mjs      # marks page; SNAP_MODE picks the mode
```

Env: `SNAP_OUT SNAP_W SNAP_H SNAP_LANG SNAP_MODE`. Example:
`SNAP_W=600 node tools/snap.mjs index.html sravaka,mahayana 0.5` for a mobile
mid-scroll shot of two modes.

import { initChrome, getMode, MODES } from './mode.js';
import { loadContent, text, drawing } from './content.js';
import { t } from './lang.js';
import { createViewer } from './viewer.js';
import { veil, initTantraGate } from './tantra.js';
import * as THREE from 'three';

initChrome();

const wrap = document.getElementById('scene-wrap');
const narrative = document.getElementById('narrative');
let viewer = null; // arrives after the text, or never (no WebGL, as for search engines)

// Slow idle orbit drift so the statue never feels frozen.
let drift = 0;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Scroll-driven camera: one pose per section, interpolate between them.
let poses = [];
const _p = new THREE.Vector3();
const _t = new THREE.Vector3();

function applyScroll() {
  if (poses.length < 2) return;
  const max = document.documentElement.scrollHeight - innerHeight;
  const progress = max > 0 ? Math.min(1, scrollY / max) : 0;
  const seg = progress * (poses.length - 1);
  const i = Math.min(poses.length - 2, Math.floor(seg));
  const k = seg - i;
  const s = k * k * (3 - 2 * k); // smoothstep between keyframes
  _p.lerpVectors(poses[i].pos, poses[i + 1].pos, s);
  _t.lerpVectors(poses[i].target, poses[i + 1].target, s);
  // Unwind the drift on the way into the closing scene, so he ends face on.
  const turn = i === poses.length - 2 ? drift * (1 - s) : drift;
  viewer.setPose(_p.applyAxisAngle(new THREE.Vector3(0, 1, 0), turn), _t);
}
addEventListener('scroll', applyScroll, { passive: true });

// A tall panel can never reach a fixed 35% visibility, so scale the
// threshold down for panels taller than the viewport (one observer each).
const observers = [];
function observePanel(p) {
  const threshold = Math.min(0.35, (innerHeight * 0.45) / Math.max(1, p.offsetHeight));
  const o = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.target.classList.toggle('visible', e.isIntersecting)),
    { threshold },
  );
  o.observe(p);
  observers.push(o);
}

async function render() {
  const mode = getMode();
  const data = await loadContent('landing', mode);

  narrative.innerHTML = `
    <section class="hero">
      <p class="eyebrow" style="font-family:var(--utility-font);letter-spacing:.14em;
         text-transform:uppercase;font-size:.75rem;color:var(--accent)">
        ${MODES[mode].label}</p>
      <h1>${data.title}</h1>
      <p class="tagline">${data.subtitle}</p>
      <p class="scroll-hint">${t('scrollHint')}</p>
    </section>
    ${data.sections.map((s) => `
      <section data-camera="${s.camera || 'full'}">
        <div class="panel${s.type === 'recollection' ? ' recollection' : ''}${s.type === 'names' ? ' names-panel' : ''}">
          <p class="eyebrow">${s.eyebrow || ''}</p>
          <h2>${s.heading}</h2>
          ${sectionBody(s)}
          ${s.citation ? `<p class="citation">${s.citation}</p>` : ''}
          ${s.door ? `<a class="door" href="${s.door.href}">${drawing(`drawings.svg#${s.door.art}`)}<span>${s.door.label} →</span></a>` : ''}
        </div>
      </section>`).join('')}
    <section class="closing" data-camera="whole">
      <h2>${t('goDeeper')}</h2>
      <ul class="halo" style="--n:${data.explore.length}">
        ${data.explore.map((x, i) => `
          <li style="--i:${i}"><a href="${x.page}.html">${drawing(`drawings.svg#${x.art}`)}
            <span><strong>${t(`nav.${x.page}`)}</strong>${x.line}</span></a></li>`).join('')}
      </ul>
    </section>`;

  computePoses();
  observers.splice(0).forEach((o) => o.disconnect());
  narrative.querySelectorAll('.panel, .halo').forEach(observePanel);
  initTantraGate(narrative);
  applyScroll();
}

// Plain sections have a body; liturgical sections carry native text and line
// arrays; the 108 names carry framing paragraphs and numbered invocations.
function sectionBody(s) {
  if (s.type === 'recollection') {
    return `
      ${s.native ? `<p class="native">${s.native}</p>` : ''}
      ${s.lead ? `<p class="recollect-lead">${s.lead}</p>` : ''}
      ${s.lines?.length ? `<div class="lines">
        ${s.lines.map((l) => `<span class="recollect-line">${l}</span>`).join('')}
      </div>` : ''}`;
  }
  if (s.type === 'names') {
    return `
      ${s.frameBefore ? `<p class="names-frame">${s.frameBefore}</p>` : ''}
      <ul class="names-grid">
        ${s.groups.map((g, i) => `<li><span class="name-n">${i + 1} / ${s.groups.length}</span>${g}</li>`).join('')}
      </ul>
      ${s.frameAfter ? `<p class="names-frame">${s.frameAfter}</p>` : ''}
      ${s.note ? `<p class="names-note">${s.note}</p>` : ''}`;
  }
  return veil(text(s.body), s.restricted);
}

// Hero looks at the whole figure, then one pose per narrative section.
function computePoses() {
  if (!viewer) return;
  const azimuths = [0, 0.5, -0.45, 0.3, -0.3, 0.55, 0.1];
  poses = [viewer.poseFor('full', 0)];
  // Hero: slide camera and target left so the statue sits right of the title.
  // On narrow screens keep it nearly centred or it leaves the frame.
  const heroShift = viewer.bSize.x * (innerWidth > 700 ? 0.5 : 0.12);
  poses[0].pos.x -= heroShift;
  poses[0].target.x -= heroShift;
  narrative.querySelectorAll('section[data-camera]').forEach((sec, i) => {
    const azimuth = sec.classList.contains('closing') ? 0 : azimuths[(i + 1) % azimuths.length];
    poses.push(viewer.poseFor(sec.dataset.camera, azimuth));
  });
}
addEventListener('resize', computePoses);

window.addEventListener('modechange', render);
await render();

try {
  viewer = await createViewer(wrap, { withTree: true });
  if (!reducedMotion) viewer.onFrame(() => { drift = (drift + 0.00012) % (2 * Math.PI); });
  viewer.onFrame(applyScroll);
  computePoses();
} catch (e) {
  console.warn('No 3D scene; the text stands alone.', e);
}

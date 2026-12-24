import { initChrome, getMode } from './mode.js';
import { loadContent, loadShared, text } from './content.js';
import { t } from './lang.js';
import { createViewer } from './viewer.js';

initChrome();

const stage = document.querySelector('.marks-stage');
const listEl = document.getElementById('marks-list');
const tabsEl = document.querySelector('.marks-tabs');
const detailEl = document.getElementById('mark-detail');

tabsEl.querySelector('button[data-group="major"]').textContent = t('majorTab');
tabsEl.querySelector('button[data-group="minor"]').textContent = t('minorTab');

document.getElementById('marks-title').textContent = t('title.marks');

let viewer = null; // arrives after the text, or never (no WebGL, as for search engines)

let base = await loadShared('marks-base');
let overlay = null;
let group = 'major'; // 'major' | 'minor'
let current = 0;

function marks() {
  return base[group].map((m) => {
    const extra = overlay?.[group]?.[String(m.n)] || {};
    return { ...m, ...extra };
  });
}

function renderList() {
  const items = marks();
  listEl.innerHTML = items.map((m, i) => `
    <li><button type="button" data-i="${i}" class="${i === current ? 'active' : ''}">
      <span class="mark-n">${m.n}</span>
      <span>${m.name || `${t('minorMark')} ${m.n}`}</span>
    </button></li>`).join('');
}

function show(i, { fly = true } = {}) {
  const items = marks();
  current = ((i % items.length) + items.length) % items.length;
  const m = items[current];
  renderList();
  listEl.querySelector('button.active')?.scrollIntoView({ block: 'nearest' });

  detailEl.innerHTML = `
    <h3>${m.n}. ${m.name || `${t('minorMark')} ${m.n}`}</h3>
    ${m.native ? `<p class="native">${m.native}</p>` : ''}
    ${text(m.description)}
    ${m.meaning ? `<p><strong>Meaning:</strong> ${m.meaning}</p>` : ''}
    ${overlay?.source ? `<p class="citation" style="font-size:.75rem;color:var(--ink-soft)">${overlay.source}</p>` : ''}
    <div class="mark-nav">
      <button type="button" id="prev-mark">${t('prev')}</button>
      <button type="button" id="next-mark">${t('next')}</button>
    </div>`;
  document.getElementById('prev-mark').onclick = () => show(current - 1);
  document.getElementById('next-mark').onclick = () => show(current + 1);

  if (fly) {
    // Alternate the approach angle so consecutive marks orbit the figure.
    const azimuth = (current % 2 ? -1 : 1) * (0.2 + (current % 5) * 0.12);
    viewer?.focus(m.anchor || 'full', { azimuth });
  }
}

tabsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-group]');
  if (!btn) return;
  group = btn.dataset.group;
  tabsEl.querySelectorAll('button').forEach((b) =>
    b.setAttribute('aria-pressed', String(b === btn)));
  show(0);
});

listEl.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-i]');
  if (btn) show(Number(btn.dataset.i));
});

addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); show(current + 1); }
  if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1); }
});

// Scrolling over the stage steps through the marks. Accumulate deltas so a
// trackpad flick counts once, with a cooldown while the camera flies.
let wheelAcc = 0;
let wheelCool = 0;
stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  const now = performance.now();
  if (now < wheelCool) return;
  wheelAcc += e.deltaY;
  if (Math.abs(wheelAcc) > 90) {
    show(current + Math.sign(wheelAcc));
    wheelAcc = 0;
    wheelCool = now + 900;
  }
}, { passive: false });

// Vertical swipe on the stage does the same on touch screens.
let touchY = null;
stage.addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
stage.addEventListener('touchend', (e) => {
  if (touchY === null) return;
  const dy = touchY - e.changedTouches[0].clientY;
  if (Math.abs(dy) > 50) show(current + Math.sign(dy));
  touchY = null;
}, { passive: true });

async function loadOverlay() {
  overlay = await loadContent('marks', getMode()).catch(() => null);
  const intro = document.getElementById('marks-intro');
  if (intro && overlay?.intro) intro.textContent = overlay.intro;
  if (intro && base.note && !document.getElementById('marks-note')) {
    intro.insertAdjacentHTML('afterend', `
      <details id="marks-note" class="marks-note">
        <summary>${base.note.heading}</summary>
        <p>${base.note.body}</p>
        <p class="citation">${base.note.citation}</p>
      </details>`);
  }
  show(current, { fly: false });
}

window.addEventListener('modechange', loadOverlay);
await loadOverlay();

try {
  viewer = await createViewer(stage);
  viewer.focus('full', { duration: 0 });
  show(current);
} catch (e) {
  console.warn('No 3D figure; the text stands alone.', e);
}

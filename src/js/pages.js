// Shared renderer for the flat content pages: deeds, teachings, tripitaka, kayas.
import { initChrome, getMode, setMode, MODES } from './mode.js';
import { loadContent, text } from './content.js';
import { veil, initTantraGate } from './tantra.js';
import { t } from './lang.js';

initChrome();

const main = document.querySelector('.page');
const page = main.dataset.page;
const YANA_ORDER = ['sravaka', 'mahayana', 'vajrayana'];

const badge = (origin) =>
  `<span class="origin-badge origin-${origin}">${MODES[origin].label}</span>`;

const sectionCard = (s) => `
  <article class="card">
    ${s.origin ? badge(s.origin) : ''}
    <h3>${s.name}</h3>
    ${s.native ? `<p class="native">${s.native}</p>` : ''}
    ${text(s.description)}
    ${s.contents?.length ? `<ul>${s.contents.map((c) => `<li>${c}</li>`).join('')}</ul>` : ''}
  </article>`;

const note = (n) => (n ? `
  <aside class="card deeds-note">
    ${n.heading ? `<h3>${n.heading}</h3>` : ''}
    ${text(n.body)}
    ${n.citation ? `<p class="citation" style="font-size:.8rem;color:var(--ink-soft);font-style:italic">${n.citation}</p>` : ''}
  </aside>` : '');

const RENDERERS = {
  deeds(d) {
    return `${note(d.prologue)}<div class="timeline">
      ${d.deeds.map((deed) => `
        <article class="deed">
          <span class="deed-n">${t('deedOf', { n: deed.n, total: d.deeds.length })}</span>
          <h3>${deed.name}</h3>
          ${deed.native ? `<p class="native" style="color:var(--accent);font-style:italic">${deed.native}</p>` : ''}
          <div class="deed-body">
            ${deed.image ? `<figure class="deed-img"><img src="${deed.image}" alt="${deed.name}" loading="lazy" /></figure>` : ''}
            <div>
              ${veil(text(deed.description), deed.restricted)}
              ${deed.citation ? `<p class="citation" style="font-size:.8rem;color:var(--ink-soft);font-style:italic">${deed.citation}</p>` : ''}
            </div>
          </div>
        </article>`).join('')}
    </div>${note(d.outro)}`;
  },
  async teachings(d) {
    // Each vehicle stacks on the last: show the earlier yānas' frameworks first.
    const mode = getMode();
    const earlier = YANA_ORDER.slice(0, YANA_ORDER.indexOf(mode));
    const layers = await Promise.all(earlier.map(async (y) => {
      const prev = await loadContent('teachings', y).catch(() => null);
      if (!prev) return '';
      return `
        <details class="foundation origin-line-${y}">
          <summary>
            ${badge(y)}
            <span class="foundation-title">${prev.system?.name || prev.title}</span>
            <span class="foundation-hint">${t('inherited')}</span>
          </summary>
          <ul class="foundation-list">
            ${prev.sections.map((s) => `<li><strong>${s.heading}</strong>${s.native ? ` <em>${s.native}</em>` : ''}</li>`).join('')}
          </ul>
          <button type="button" class="switch-mode" data-mode="${y}">
            ${t('readInFull', { mode: MODES[y].label })}</button>
        </details>`;
    }));
    return `${d.epigraph ? `
      <blockquote class="epigraph">
        <p>${d.epigraph.text}</p>
        ${d.epigraph.citation ? `<cite>${d.epigraph.citation}</cite>` : ''}
      </blockquote>` : ''}
      ${layers.join('')}
      <div class="card-grid">
        ${d.sections.map((s) => `
          <article class="card">
            <h3>${s.heading}</h3>
            ${s.native ? `<p class="native">${s.native}</p>` : ''}
            ${veil(text(s.body), s.restricted)}
          </article>`).join('')}
      </div>`;
  },
  tripitaka(d) {
    const baskets = d.baskets.map((b) => {
      if (!b.sections) return null; // simple card, collected below
      return `
        <section class="basket origin-line-${b.origin || 'sravaka'}">
          <header class="basket-head">
            ${b.origin ? badge(b.origin) : ''}
            <h2>${b.name}</h2>
            ${b.native ? `<p class="native">${b.native}</p>` : ''}
            ${b.description ? `<p class="basket-desc">${b.description}</p>` : ''}
          </header>
          <div class="card-grid">${b.sections.map(sectionCard).join('')}</div>
        </section>`;
    });
    const simple = d.baskets.filter((b) => !b.sections);
    return `
      ${simple.length ? `<div class="card-grid">${simple.map(sectionCard).join('')}</div>` : ''}
      ${baskets.filter(Boolean).join('')}`;
  },
  kayas(d) {
    if (d.unavailable) {
      return `<div class="card"><p>${d.unavailable}</p>
        <p><a href="index.html">${t('returnHome')}</a></p></div>`;
    }
    return `<div class="card-grid">
      ${d.kayas.map((k) => `
        <article class="card">
          <h3>${k.name}</h3>
          ${k.native ? `<p class="native">${k.native}</p>` : ''}
          ${text(k.description)}
          ${k.citation ? `<p class="citation" style="font-size:.8rem;color:var(--ink-soft);font-style:italic">${k.citation}</p>` : ''}
        </article>`).join('')}
    </div>${note(d.note)}`;
  },
};

async function render() {
  const mode = getMode();
  const data = await loadContent(page, mode);
  main.innerHTML = `
    <p class="eyebrow" style="font-family:var(--utility-font);letter-spacing:.14em;
       text-transform:uppercase;font-size:.75rem;color:var(--accent)">${MODES[mode].label}</p>
    <h1 class="page-title">${data.title}</h1>
    <p class="page-intro">${data.intro || ''}</p>
    ${data.source ? `<p class="source-note">${t('source')} ${data.source}</p>` : ''}
    ${data.system ? `<p class="source-note">${t('framework')} <a href="${data.system.url}" target="_blank" rel="noopener">${data.system.name}</a>${data.system.note ? ` — ${data.system.note}` : ''}</p>` : ''}
    ${await RENDERERS[page](data)}
    ${data.next ? `
      <button type="button" class="ghost-next switch-mode" data-mode="${data.next.mode}">
        <span class="origin-badge origin-${data.next.mode}">${MODES[data.next.mode].label}</span>
        ${data.next.label}
      </button>` : ''}`;

  main.querySelectorAll('.switch-mode').forEach((btn) =>
    btn.addEventListener('click', () => setMode(btn.dataset.mode)));
  initTantraGate(main);
}

window.addEventListener('modechange', render);
await render();

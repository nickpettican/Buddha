// Shared renderer for the flat content pages: deeds, teachings, tripitaka, travels, kayas.
import { initChrome, getMode, setMode, MODES } from './mode.js';
import { loadContent, text, drawing } from './content.js';
import { veil, initTantraGate } from './tantra.js';
import { t } from './lang.js';

initChrome();

const main = document.querySelector('.page');
const page = main.dataset.page;
const YANA_ORDER = ['sravaka', 'mahayana', 'vajrayana'];

const badge = (origin) =>
  `<span class="origin-badge origin-${origin}">${MODES[origin].label}</span>`;

// Optional card extras: a collapsible list, a citation, onward links.
const extras = (c) => `
    ${c.chapters ? `<details class="chapters"><summary>${c.chapters.label}</summary>
      <ol>${c.chapters.items.map((i) => `<li>${i}</li>`).join('')}</ol></details>` : ''}
    ${c.citation ? `<p class="citation">${c.citation}</p>` : ''}
    ${c.links ? `<p class="links">${c.links.map((l) =>
      `<a href="${l.url}"${/^https?:/.test(l.url) ? ' target="_blank" rel="noopener"' : ''}>${l.label}</a>`).join('')}</p>` : ''}`;

const list = (items) => (items?.length ? `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>` : '');

// One card per row: line drawing and name on the left, text on the right.
// The drawing's id is also the card's, so other pages can link to it.
const rowCard = (art, name, native, body) => `
  <article class="card row-card" id="${art.split('#')[1]}">
    <header>
      ${drawing(art)}
      <div><h3>${name}</h3>${native ? `<p class="native">${native}</p>` : ''}</div>
    </header>
    <div>${body}</div>
  </article>`;

const sectionCard = (s) => `
  <article class="card">
    ${s.origin ? badge(s.origin) : ''}
    <h3>${s.name}</h3>
    ${s.native ? `<p class="native">${s.native}</p>` : ''}
    ${text(s.description)}
    ${list(s.contents)}
    ${extras(s)}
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
            ${deed.image ? `<figure class="deed-img"><img src="/${deed.image}" alt="${deed.name}" loading="lazy" /></figure>` : ''}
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
        ${d.sections.map((s) => rowCard(`drawings.svg#${s.art}`, s.heading, s.native,
          veil(text(s.body) + list(s.contents), s.restricted) + extras(s))).join('')}
      </div>`;
  },
  tripitaka(d) {
    const baskets = d.baskets.map((b) => {
      if (!b.sections) return null; // simple card, collected below
      return `
        <section class="basket origin-line-${b.origin || 'sravaka'}" id="${b.art}">
          <header class="basket-head">
            ${drawing(`drawings.svg#${b.art}`)}
            <div>
              ${b.origin ? badge(b.origin) : ''}
              <h2>${b.name}</h2>
              ${b.native ? `<p class="native">${b.native}</p>` : ''}
              ${b.description ? `<p class="basket-desc">${b.description}</p>` : ''}
            </div>
          </header>
          <div class="card-grid">${b.sections.map(sectionCard).join('')}</div>
        </section>`;
    });
    const simple = d.baskets.filter((b) => !b.sections);
    return `
      ${simple.length ? `<div class="card-grid">${simple.map((b) => rowCard(`drawings.svg#${b.art}`, b.name, b.native,
        text(b.description) + list(b.contents) + extras(b))).join('')}</div>` : ''}
      ${baskets.filter(Boolean).join('')}`;
  },
  travels(d) {
    return `<div class="card-grid">${d.places.map((p) => rowCard(`outlines.svg#${p.map}`, p.name, p.native,
      text(p.description) + list(p.contents) + extras(p))).join('')}</div>${note(d.note)}`;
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
// The cards arrive after the browser has looked for the #hash, so look again,
// and once more when the web fonts have changed the height of the cards above.
const toHash = () => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
if (location.hash) {
  toHash();
  document.fonts.ready.then(toHash);
}

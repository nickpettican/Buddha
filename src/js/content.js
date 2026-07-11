import { getMode } from './mode.js';
import { getLang, t } from './lang.js';

const cache = new Map();

// Fetch a content JSON for the active language, falling back to English so a
// missing or partial translation never blanks a page.
function fetchJson(rel) {
  if (!cache.has(rel)) {
    cache.set(rel, fetch(`content/${rel}.json`).then((r) => {
      if (!r.ok) throw new Error(`content ${rel}: ${r.status}`);
      return r.json();
    }));
  }
  return cache.get(rel);
}

function localised(rel) {
  const lang = getLang();
  return lang === 'en'
    ? fetchJson(`en/${rel}`)
    : fetchJson(`${lang}/${rel}`).catch(() => fetchJson(`en/${rel}`));
}

export function loadContent(page, mode = getMode()) {
  return localised(`${mode}/${page}`);
}

export function loadShared(name) {
  return localised(`shared/${name}`);
}

// Render helper: descriptions still pending extraction render as a quiet note.
export function text(value, pendingLabel = t('pending')) {
  return value
    ? `<p>${value}</p>`
    : `<p class="pending">${pendingLabel}</p>`;
}

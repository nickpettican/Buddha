// Mode (yana) state + injected header. Every page imports this first.
import { getLang, inPath, t, LANGS, LANG_NAMES } from './lang.js';
import { initConsent } from './consent.js';

export const MODES = {
  sravaka: { label: 'Śrāvakayāna', short: 'Śrāvaka' },
  mahayana: { label: 'Mahāyāna', short: 'Mahā' },
  vajrayana: { label: 'Vajrayāna', short: 'Vajra' },
};

const NAV = [
  ['index.html', 'nav.index'],
  ['marks.html', 'nav.marks'],
  ['deeds.html', 'nav.deeds'],
  ['teachings.html', 'nav.teachings'],
  ['tripitaka.html', 'nav.tripitaka'],
  ['travels.html', 'nav.travels'],
  ['kayas.html', 'nav.kayas'],
];

export function getMode() {
  const m = inPath(Object.keys(MODES)) ?? localStorage.getItem('yana');
  return m in MODES ? m : 'mahayana';
}

// The address and title of a page in one language and vehicle. The defaults (English,
// Mahāyāna) stay out of the address. Also used by the build: see tools/seo.mjs.
export function address(page, lang, mode) {
  const dirs = [lang !== 'en' && lang, mode !== 'mahayana' && mode].filter(Boolean);
  return ['', ...dirs, page === 'index' ? '' : `${page}.html`].join('/');
}

export function pageTitle(page, lang, mode) {
  const site = t('siteTitle', null, lang);
  const title = t(`title.${page}`, null, lang);
  const { label } = MODES[mode];
  if (page === 'index') return `${site} — ${title}${mode === 'mahayana' ? '' : ` (${label})`}`;
  return `${title} (${label}) — ${site}`;
}

const currentPage = () => location.pathname.split('/').pop().replace('.html', '') || 'index';

export function setMode(mode) {
  if (mode === getMode()) return;
  const veil = document.querySelector('.mode-veil');
  veil.classList.add('active');
  setTimeout(() => {
    localStorage.setItem('yana', mode);
    document.documentElement.dataset.mode = mode;
    syncAddress(mode);
    syncHeader();
    window.dispatchEvent(new CustomEvent('modechange', { detail: { mode } }));
    setTimeout(() => veil.classList.remove('active'), 150);
  }, 350);
}

// Show the address of what is on screen, so that it can be shared. No navigation.
function syncAddress(mode) {
  history.replaceState(null, '', address(currentPage(), getLang(), mode) + location.search + location.hash);
  document.title = pageTitle(currentPage(), getLang(), mode);
}

function syncHeader() {
  const mode = getMode();
  document.querySelectorAll('.yana-wheel a').forEach((a) => {
    a.setAttribute('aria-current', String(a.dataset.mode === mode));
  });
  document.querySelectorAll('.lang-menu a').forEach((a) => {
    a.href = address(currentPage(), a.dataset.lang, mode);
  });
  // The kāyas are a Mahāyāna/Vajrayāna doctrine; hide the page in Śrāvaka mode.
  const kayasLink = document.querySelector('.site-nav a[href="kayas.html"]');
  if (kayasLink) kayasLink.classList.toggle('nav-hidden', mode === 'sravaka');
}

export function initChrome() {
  document.documentElement.dataset.mode = getMode();
  document.documentElement.lang = getLang();
  syncAddress(getMode());
  const here = `${currentPage()}.html`;

  const header = document.createElement('header');
  header.className = 'site-header';
  const lang = getLang();
  header.innerHTML = `
    <a class="site-title" href="index.html">${t('siteTitle')}</a>
    <button type="button" class="nav-toggle" aria-expanded="false" aria-label="${t('menu')}">
      <span></span><span></span><span></span>
    </button>
    <nav class="site-nav" aria-label="Site">
      ${NAV.map(([href, key]) =>
        `<a href="${href}" ${href === here ? 'aria-current="page"' : ''}>${t(key)}</a>`).join('')}
    </nav>
    <div class="yana-wheel" role="group" aria-label="${t('yanaWheelLabel')}">
      ${Object.entries(MODES).map(([key, m]) => `
        <a href="${address(currentPage(), lang, key)}" class="yana-${key}" data-mode="${key}" title="${m.label}">
          <span class="yana-dot" aria-hidden="true"></span>
          <span class="yana-full">${m.label}</span>
          <span class="yana-short">${m.short}</span>
        </a>`).join('')}
    </div>
    <div class="lang-select">
      <button type="button" class="lang-current" aria-haspopup="listbox" aria-expanded="false"
        title="${t('langSwitch')}">
        <span class="lang-icon" aria-hidden="true"></span>
        <span class="lang-code">${lang.toUpperCase()}</span>
      </button>
      <ul class="lang-menu" role="listbox" aria-label="${t('langSwitch')}">
        ${LANGS.map((l) => `
          <li role="option" aria-selected="${l === lang}">
            <a data-lang="${l}" hreflang="${l}" lang="${l}">${LANG_NAMES[l]}</a>
          </li>`).join('')}
      </ul>
    </div>`;

  header.querySelector('.yana-wheel').addEventListener('click', (e) => {
    const link = e.target.closest('a[data-mode]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return; // let new tabs open
    e.preventDefault();
    setMode(link.dataset.mode);
  });

  const langSelect = header.querySelector('.lang-select');
  const langBtn = langSelect.querySelector('.lang-current');
  langBtn.addEventListener('click', () => {
    const open = langSelect.classList.toggle('open');
    langBtn.setAttribute('aria-expanded', String(open));
  });
  langSelect.querySelector('.lang-menu').addEventListener('click', (e) => {
    const link = e.target.closest('a[data-lang]');
    if (link) localStorage.setItem('lang', link.dataset.lang); // then the link does its work
  });
  // Close on outside click or Escape.
  document.addEventListener('click', (e) => {
    if (!langSelect.contains(e.target)) {
      langSelect.classList.remove('open');
      langBtn.setAttribute('aria-expanded', 'false');
    }
  });
  langSelect.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { langSelect.classList.remove('open'); langBtn.setAttribute('aria-expanded', 'false'); langBtn.focus(); }
  });

  const toggle = header.querySelector('.nav-toggle');
  toggle.addEventListener('click', () => {
    const open = header.classList.toggle('nav-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  header.querySelector('.site-nav').addEventListener('click', () => {
    header.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded', 'false');
  });

  const veil = document.createElement('div');
  veil.className = 'mode-veil';
  veil.setAttribute('aria-hidden', 'true');

  document.body.prepend(header, veil);
  syncHeader();
  initConsent();
}

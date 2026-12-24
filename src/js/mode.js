// Mode (yana) state + injected header. Every page imports this first.
import { getLang, setLang, t, LANGS, LANG_NAMES } from './lang.js';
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
  const m = localStorage.getItem('yana');
  return m in MODES ? m : 'mahayana';
}

export function setMode(mode) {
  if (mode === getMode()) return;
  const veil = document.querySelector('.mode-veil');
  veil.classList.add('active');
  setTimeout(() => {
    localStorage.setItem('yana', mode);
    document.documentElement.dataset.mode = mode;
    syncHeader();
    window.dispatchEvent(new CustomEvent('modechange', { detail: { mode } }));
    setTimeout(() => veil.classList.remove('active'), 150);
  }, 350);
}

function syncHeader() {
  const mode = getMode();
  document.querySelectorAll('.yana-wheel button').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  });
  // The kāyas are a Mahāyāna/Vajrayāna doctrine; hide the page in Śrāvaka mode.
  const kayasLink = document.querySelector('.site-nav a[href="kayas.html"]');
  if (kayasLink) kayasLink.classList.toggle('nav-hidden', mode === 'sravaka');
}

export function initChrome() {
  document.documentElement.dataset.mode = getMode();
  document.documentElement.lang = getLang();
  const here = location.pathname.split('/').pop() || 'index.html';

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
        <button type="button" class="yana-${key}" data-mode="${key}" aria-pressed="false" title="${m.label}">
          <span class="yana-dot" aria-hidden="true"></span>
          <span class="yana-full">${m.label}</span>
          <span class="yana-short">${m.short}</span>
        </button>`).join('')}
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
            <button type="button" data-lang="${l}">${LANG_NAMES[l]}</button>
          </li>`).join('')}
      </ul>
    </div>`;

  header.querySelector('.yana-wheel').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-mode]');
    if (btn) setMode(btn.dataset.mode);
  });

  const langSelect = header.querySelector('.lang-select');
  const langBtn = langSelect.querySelector('.lang-current');
  langBtn.addEventListener('click', () => {
    const open = langSelect.classList.toggle('open');
    langBtn.setAttribute('aria-expanded', String(open));
  });
  langSelect.querySelector('.lang-menu').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-lang]');
    if (btn) setLang(btn.dataset.lang);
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

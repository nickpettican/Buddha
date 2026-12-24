// Cookie notice + Google Analytics. Nothing is requested from Google Analytics until the
// reader accepts; the choice lives in localStorage.cookies ('yes' | 'no' | 'withdrawn').
import { t } from './lang.js';

const KEY = 'cookies';
const GTM_ID = 'GTM-WNQ72NTW';

function loadAnalytics() {
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  // The notice only asks about statistics, so advertising stays off whatever the container holds.
  gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  });
  gtag('js', new Date());
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.append(s);
}

// Analytics sets _ga* on the widest domain it can, so expire them on every parent domain.
function clearAnalyticsCookies() {
  const host = location.hostname.split('.');
  const domains = ['', ...host.map((_, i) => `; domain=${host.slice(i).join('.')}`)];
  for (const [name] of document.cookie.split('; ').map((c) => c.split('='))) {
    if (name.startsWith('_ga')) domains.forEach((d) => { document.cookie = `${name}=; max-age=0; path=/${d}`; });
  }
}

export function initConsent() {
  const dialog = document.createElement('dialog');
  dialog.className = 'tantra-dialog cookie-dialog';
  dialog.tabIndex = -1;
  // Non-modal, so the site stays usable. Focus the notice itself, not its first link.
  const open = () => { if (!dialog.open) dialog.show(); dialog.focus(); };
  dialog.setAttribute('aria-labelledby', 'cookie-title');
  dialog.innerHTML = `
    <h2 id="cookie-title">${t('cookieTitle')}</h2>
    <p>${t('cookieBody')}</p>
    <div class="tantra-actions">
      <button type="button" class="tantra-accept" value="no">${t('cookieDecline')}</button>
      <button type="button" class="tantra-accept" value="yes">${t('cookieAccept')}</button>
    </div>`;
  dialog.addEventListener('click', ({ target }) => {
    if (!target.value) return;
    const before = localStorage.getItem(KEY);
    dialog.close();
    if (target.value === before) return;
    // Analytics can't be unloaded, and rewrites its cookie as the page closes: reload, then clear.
    const withdrawing = before === 'yes';
    localStorage.setItem(KEY, withdrawing ? 'withdrawn' : target.value);
    if (withdrawing) location.reload();
    else if (target.value === 'yes') loadAnalytics();
  });

  // The way back to the choice, on every page.
  let host = document.querySelector('.site-footer, .marks-list');
  if (!host) {
    host = document.createElement('footer');
    host.className = 'site-footer';
    document.body.append(host);
  }
  const reopen = document.createElement('button');
  reopen.type = 'button';
  reopen.className = 'cookie-settings';
  reopen.textContent = t('cookieSettings');
  reopen.addEventListener('click', open);
  host.append(reopen);

  document.body.append(dialog);
  const choice = localStorage.getItem(KEY);
  if (choice === 'yes') loadAnalytics();
  else if (choice === 'withdrawn') { clearAnalyticsCookies(); localStorage.setItem(KEY, 'no'); }
  else if (choice !== 'no') open();
}

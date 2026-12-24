// Courtesy gate for restricted tantric passages: blurred until the reader
// accepts a notice, in the manner of 84000's tantra warning. localStorage
// remembers acceptance. This is a mark of respect, not security.
import { t } from './lang.js';

const KEY = 'tantra-ok';

export const tantraAccepted = () => localStorage.getItem(KEY) === '1';

// Wrap already-rendered HTML in a veil when a content item is restricted.
export function veil(html, restricted) {
  if (!restricted || tantraAccepted()) return html;
  return `<div class="tantra-veil" role="button" tabindex="0" data-nosnippet
      aria-label="${t('restrictedAria')}">
    <div class="tantra-inner" aria-hidden="true">${html}</div>
    <span class="tantra-tag">${t('restrictedTag')}</span>
  </div>`;
}

let dialog = null;
function ensureDialog() {
  if (dialog) return dialog;
  dialog = document.createElement('dialog');
  dialog.className = 'tantra-dialog';
  dialog.innerHTML = `
    <h2>${t('tantraTitle')}</h2>
    <p>${t('tantraP1')}</p>
    <p>${t('tantraP2')}</p>
    <div class="tantra-actions">
      <button type="button" class="tantra-decline">${t('tantraDecline')}</button>
      <button type="button" class="tantra-accept">${t('tantraAccept')}</button>
    </div>`;
  document.body.appendChild(dialog);
  dialog.querySelector('.tantra-accept').addEventListener('click', () => {
    localStorage.setItem(KEY, '1');
    document.querySelectorAll('.tantra-veil').forEach((v) => {
      v.classList.add('revealed');
      v.removeAttribute('role');
      v.removeAttribute('tabindex');
      v.querySelector('.tantra-inner')?.removeAttribute('aria-hidden');
    });
    dialog.close();
  });
  dialog.querySelector('.tantra-decline').addEventListener('click', () => dialog.close());
  return dialog;
}

// Call after rendering a page that may contain veils.
export function initTantraGate(root = document) {
  root.querySelectorAll('.tantra-veil:not(.revealed)').forEach((v) => {
    const open = () => ensureDialog().showModal();
    v.addEventListener('click', open);
    v.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
  });
}

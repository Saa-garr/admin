/* Modal, Drawer ও ConfirmDialog কম্পোনেন্ট — ফোকাস ট্র্যাপ, ESC বন্ধ ও আগের ফোকাস পুনরুদ্ধার */

import { ic } from '../core/icons.js';
import { esc } from '../core/format.js';
import { renderButton } from './button.js';

function getFocusable(container) {
  return [...container.querySelectorAll('a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])')];
}

export function openOverlay({
  title = '',
  bodyHtml = '',
  footerHtml = '',
  mode = 'modal',
  size = 'md',
  onMount = null,
  onClose = null,
} = {}) {
  const root = document.getElementById('tb-modal-root') || document.body;
  const previousFocus = document.activeElement;

  const backdrop = document.createElement('div');
  backdrop.className = `tb-backdrop${mode === 'drawer' ? ' tb-backdrop--drawer' : ''}`;
  backdrop.innerHTML = `
    <div class="${mode === 'drawer' ? `tb-drawer tb-drawer--${size}` : `tb-modal tb-modal--${size}`}"
         role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="tb-modal-head">
        <h2 class="tb-modal-title">${esc(title)}</h2>
        <button type="button" class="tb-btn-ic" data-close-overlay aria-label="বন্ধ করুন">
          ${ic('x', 'tb-ic--sm')}
        </button>
      </div>
      <div class="tb-modal-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="tb-modal-foot">${footerHtml}</div>` : ''}
    </div>`;

  const close = () => {
    document.removeEventListener('keydown', onKeyDown);
    backdrop.remove();
    if (previousFocus && typeof previousFocus.focus === 'function') {
      try {
        previousFocus.focus();
      } catch (e) {}
    }
    if (typeof onClose === 'function') onClose();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      close();
      return;
    }
    if (e.key === 'Tab') {
      const items = getFocusable(backdrop);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop || e.target.closest('[data-close-overlay]')) {
      close();
    }
  });
  document.addEventListener('keydown', onKeyDown);
  root.appendChild(backdrop);

  const firstInput = getFocusable(backdrop)[1] || getFocusable(backdrop)[0];
  firstInput?.focus();

  if (typeof onMount === 'function') {
    onMount(backdrop, close);
  }

  return { el: backdrop, close };
}

export function openConfirmDialog({
  title = 'নিশ্চিত করুন',
  message = 'মুছলে আর ফেরানো যাবে না। আপনি কি নিশ্চিত?',
  confirmLabel = 'মুছে ফেলুন',
  cancelLabel = 'বাতিল',
  typeToConfirm = '',
  archiveLabel = '',
  onArchive = null,
  onConfirm = null,
} = {}) {
  const bodyHtml = `
    <div class="tb-stack">
      <p>${esc(message)}</p>
      ${typeToConfirm ? `
        <div class="tb-field">
          <label class="tb-label" for="tb-confirm-type">নিশ্চিত করতে <strong>${esc(typeToConfirm)}</strong> লিখুন</label>
          <input id="tb-confirm-type" class="tb-input" type="text" placeholder="${esc(typeToConfirm)}" autocomplete="off">
        </div>
      ` : ''}
    </div>`;

  const footerHtml = `
    ${archiveLabel ? renderButton({ label: archiveLabel, variant: 'outline', id: 'tb-dlg-archive' }) : ''}
    ${renderButton({ label: cancelLabel, variant: 'ghost', attrs: 'data-close-overlay' })}
    ${renderButton({ label: confirmLabel, variant: 'danger', id: 'tb-dlg-confirm', disabled: Boolean(typeToConfirm) })}
  `;

  return openOverlay({
    title,
    bodyHtml,
    footerHtml,
    size: 'sm',
    onMount: (el, close) => {
      const confirmBtn = el.querySelector('#tb-dlg-confirm');
      const typeInput = el.querySelector('#tb-confirm-type');
      typeInput?.addEventListener('input', () => {
        confirmBtn.disabled = typeInput.value.trim() !== typeToConfirm;
      });
      confirmBtn?.addEventListener('click', () => {
        if (typeof onConfirm === 'function') onConfirm();
        close();
      });
      el.querySelector('#tb-dlg-archive')?.addEventListener('click', () => {
        if (typeof onArchive === 'function') onArchive();
        close();
      });
    },
  });
}

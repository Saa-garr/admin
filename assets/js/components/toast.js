/* Toast বিজ্ঞপ্তি কম্পোনেন্ট — ডান-নিচে (মোবাইলে উপরে), ৩–৪ সেকেন্ডে অদৃশ্য, পূর্বাবস্থা সমর্থন */

import { esc } from '../core/format.js';
import { ic } from '../core/icons.js';

export function showToast(message, { type = 'ok', duration = 3500, undoLabel = '', onUndo = null } = {}) {
  const root = document.getElementById('tb-toast-root');
  if (!root) return;

  const toast = document.createElement('div');
  toast.className = `tb-toast tb-toast--${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;min-width:0;">
      ${ic(type === 'err' ? 'alert-circle' : type === 'warn' ? 'alert-triangle' : 'check-circle', 'tb-ic--sm')}
      <span>${esc(message)}</span>
    </div>
    <div style="display:flex;align-items:center;gap:8px;">
      ${undoLabel ? `<button type="button" class="tb-toast-undo">${esc(undoLabel)}</button>` : ''}
      <button type="button" class="tb-toast-close" aria-label="বন্ধ করুন" style="color:inherit;opacity:0.8;">
        ${ic('x', 'tb-ic--sm')}
      </button>
    </div>
  `;

  const remove = () => {
    if (toast.parentNode) toast.remove();
  };

  toast.querySelector('.tb-toast-close')?.addEventListener('click', remove);
  toast.querySelector('.tb-toast-undo')?.addEventListener('click', () => {
    if (typeof onUndo === 'function') onUndo();
    remove();
  });

  root.appendChild(toast);
  if (duration > 0) {
    setTimeout(remove, duration);
  }
}

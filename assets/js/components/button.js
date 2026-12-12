/* বাটন, আইকন বাটন, FAB ও অ্যাকশন মেনু (⋮) কম্পোনেন্ট */

import { ic } from '../core/icons.js';
import { esc } from '../core/format.js';

/**
 * @param {Object} props
 * @param {string} props.label বাটনের লেখা
 * @param {'primary'|'dark'|'outline'|'outline-gold'|'ghost'|'danger'|'danger-outline'} [props.variant='outline']
 * @param {'sm'|'md'|'lg'} [props.size='md']
 * @param {string} [props.icon] বাম পাশের Lucide আইকন
 * @param {boolean} [props.loading=false] লোডিং অবস্থা
 * @param {boolean} [props.disabled=false]
 * @param {boolean} [props.full=false]
 * @param {string} [props.id]
 * @param {string} [props.type='button']
 * @param {string} [props.attrs=''] অতিরিক্ত data-* বা অ্যাট্রিবিউট
 */
export function renderButton({
  label = '',
  variant = 'outline',
  size = 'md',
  icon = '',
  loading = false,
  disabled = false,
  full = false,
  id = '',
  type = 'button',
  attrs = '',
} = {}) {
  const cls = [
    'tb-btn',
    `tb-btn--${variant}`,
    size !== 'md' ? `tb-btn--${size}` : '',
    full ? 'tb-btn--full' : '',
    loading ? 'is-loading' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const iconHtml = icon && !loading ? ic(icon, 'tb-ic--sm') : '';
  const loadHtml = loading ? '<span class="tb-btn-dots" aria-hidden="true"><i></i><i></i><i></i></span>' : '';

  return `<button type="${esc(type)}" ${id ? `id="${esc(id)}"` : ''} class="${cls}" ${disabled || loading ? 'disabled' : ''} ${attrs}>
    ${loadHtml}${iconHtml}<span>${esc(label)}</span>
  </button>`;
}

export function renderIconButton({ icon, ariaLabel, variant = '', id = '', attrs = '' }) {
  return `<button type="button" ${id ? `id="${esc(id)}"` : ''} class="tb-btn-ic ${variant ? `tb-btn-ic--${esc(variant)}` : ''}" aria-label="${esc(ariaLabel)}" title="${esc(ariaLabel)}" ${attrs}>
    ${ic(icon, 'tb-ic--sm')}
  </button>`;
}

/** অ্যাকশন মেনু (⋮) রেন্ডার করে ও ডেলিগেটেড ক্লিক হ্যান্ডল করে */
export function renderActionMenu({ id = '', items = [] }) {
  return `
    <div class="tb-action-menu" ${id ? `data-menu-id="${esc(id)}"` : ''}>
      <button type="button" class="tb-btn-ic tb-action-menu-trigger" aria-haspopup="true" aria-expanded="false" aria-label="আরও অ্যাকশন">
        ${ic('more-vertical', 'tb-ic--sm')}
      </button>
      <div class="tb-action-menu-list" hidden role="menu">
        ${items
          .map(
            (it) => `<button type="button" role="menuitem" class="tb-action-menu-item${it.danger ? ' is-danger' : ''}"
              data-action="${esc(it.action || '')}" data-id="${esc(it.id ?? '')}">
              ${it.icon ? ic(it.icon, 'tb-ic--sm') : ''}<span>${esc(it.label)}</span>
            </button>`
          )
          .join('')}
      </div>
    </div>`;
}

export function bindActionMenus(root = document, onSelect) {
  root.addEventListener('click', (e) => {
    const trigger = e.target.closest('.tb-action-menu-trigger');
    if (trigger) {
      e.stopPropagation();
      const wrap = trigger.closest('.tb-action-menu');
      const list = wrap?.querySelector('.tb-action-menu-list');
      const willOpen = list?.hidden;
      root.querySelectorAll('.tb-action-menu-list').forEach((el) => (el.hidden = true));
      if (list) {
        list.hidden = !willOpen;
        trigger.setAttribute('aria-expanded', String(willOpen));
      }
      return;
    }

    const item = e.target.closest('.tb-action-menu-item');
    if (item) {
      const list = item.closest('.tb-action-menu-list');
      if (list) list.hidden = true;
      if (typeof onSelect === 'function') {
        onSelect(item.dataset.action, item.dataset.id, item);
      }
      return;
    }

    root.querySelectorAll('.tb-action-menu-list').forEach((el) => (el.hidden = true));
  });
}

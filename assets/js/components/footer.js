/* ফুটার ও মোবাইল বটম নেভিগেশন কম্পোনেন্ট */

import { ic } from '../core/icons.js';
import { esc } from '../core/format.js';
import { t } from '../core/i18n.js';
import { getThemeConfig } from '../core/theme.js';

export function renderFooter(container) {
  if (!container) return;
  const visible = getThemeConfig()?.footer?.visible !== false;
  container.hidden = !visible;
  if (!visible) return;

  container.innerHTML = `
    <span>${esc(t('footer.copy', '© ২০২৬ তাইয়্যিব বাজার · অ্যাডমিন ড্যাশবোর্ড v1.0'))}</span>
    <div class="tb-footer-links">
      <a href="#/components">কম্পোনেন্ট গাইড</a>
      <a href="#/settings">${esc(t('footer.support', 'সাপোর্ট ও সহায়িকা'))}</a>
      <a href="../index.html" target="_blank" rel="noopener">মূল ওয়েবসাইট ↗</a>
    </div>
  `;
}

export function renderBottomNav(container, { currentRoute = '/dashboard', onMoreClick } = {}) {
  if (!container) return;
  const items = [
    { route: '/dashboard', icon: 'layout-dashboard', label: 'ড্যাশবোর্ড' },
    { route: '/orders', icon: 'clipboard-list', label: 'অর্ডার' },
    { route: '/products', icon: 'package', label: 'পণ্য' },
    { route: '/customers', icon: 'users', label: 'গ্রাহক' },
  ];

  container.innerHTML =
    items
      .map((item) => {
        const active =
          currentRoute === item.route ||
          (item.route !== '/dashboard' && currentRoute.startsWith(item.route + '/'));
        return `
          <a href="#${esc(item.route)}" class="tb-bn-item${active ? ' is-active' : ''}">
            ${ic(item.icon, 'tb-ic--sm')}
            <span>${esc(item.label)}</span>
          </a>`;
      })
      .join('') +
    `<button type="button" class="tb-bn-item" id="tb-bn-more-btn" aria-label="সব মেনু দেখুন">
       ${ic('menu', 'tb-ic--sm')}
       <span>আরও</span>
     </button>`;

  container.querySelector('#tb-bn-more-btn')?.addEventListener('click', () => {
    if (typeof onMoreClick === 'function') onMoreClick();
  });
}

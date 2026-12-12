/* কমান্ড প্যালেট (Ctrl+K) — পেজ, পণ্য, অর্ডার ও গ্রাহক দ্রুত খোঁজা */

import { ic } from '../core/icons.js';
import { esc, tk } from '../core/format.js';
import { api } from '../core/api.js';
import { navigate } from '../core/router.js';
import { getMenuConfig } from './sidebar.js';
import { openOverlay } from './modal.js';

export function openCommandPalette() {
  const menu = getMenuConfig();
  const pages = [];
  (menu?.groups || []).forEach((g) => {
    (g.items || []).forEach((it) => {
      pages.push({ type: 'পেজ', title: it.label, sub: g.label, route: it.route, icon: it.icon });
    });
  });
  pages.push({ type: 'পেজ', title: 'কম্পোনেন্ট লাইব্রেরি', sub: 'স্টাইলগাইড', route: '/components', icon: 'layers' });

  const bodyHtml = `
    <div class="tb-field">
      <div class="tb-input-group">
        <span class="tb-input-addon">${ic('search', 'tb-ic--sm')}</span>
        <input id="tb-cmd-input" class="tb-input" type="search" placeholder="পেজ, পণ্য, অর্ডার বা গ্রাহকের নাম লিখুন…" autocomplete="off">
      </div>
    </div>
    <div id="tb-cmd-results" class="tb-cmd-list" role="listbox"></div>
  `;

  openOverlay({
    title: 'দ্রুত অনুসন্ধান (Ctrl+K)',
    bodyHtml,
    size: 'md',
    onMount: async (overlayEl, close) => {
      const input = overlayEl.querySelector('#tb-cmd-input');
      const listEl = overlayEl.querySelector('#tb-cmd-results');

      const [products, orders, customers] = await Promise.all([
        api.list('products'),
        api.list('orders'),
        api.list('customers'),
      ]);

      const allEntries = [
        ...pages,
        ...(Array.isArray(products) ? products.map((p) => ({
          type: 'পণ্য',
          title: p.name,
          sub: `${p.sku || ''} · ${tk(p.price)}`,
          route: `/products/${p.id}/edit`,
          icon: 'package',
        })) : []),
        ...(Array.isArray(orders) ? orders.map((o) => ({
          type: 'অর্ডার',
          title: `অর্ডার #${o.id}`,
          sub: `${o.customer_name || ''} · ${tk(o.total)}`,
          route: `/orders/${o.id}`,
          icon: 'clipboard-list',
        })) : []),
        ...(Array.isArray(customers) ? customers.map((c) => ({
          type: 'গ্রাহক',
          title: c.name,
          sub: c.phone || '',
          route: `/customers/${c.id}`,
          icon: 'user',
        })) : []),
      ];

      const renderList = (q = '') => {
        const term = q.trim().toLowerCase();
        const matches = term
          ? allEntries.filter((x) => `${x.title} ${x.sub} ${x.type}`.toLowerCase().includes(term)).slice(0, 14)
          : pages.slice(0, 10);

        listEl.innerHTML = matches.length
          ? matches
              .map(
                (m) => `
                  <button type="button" class="tb-cmd-item" data-route="${esc(m.route)}">
                    <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                      ${ic(m.icon, 'tb-ic--sm')}
                      <div style="min-width:0;">
                        <div style="font-weight:600;font-size:14px;">${esc(m.title)}</div>
                        <div class="tb-muted" style="font-size:12px;">${esc(m.sub)}</div>
                      </div>
                    </div>
                    <span class="tb-badge tb-badge--neutral">${esc(m.type)}</span>
                  </button>`
              )
              .join('')
          : '<div class="tb-muted" style="padding:16px;text-align:center;">কোনো ফলাফল পাওয়া যায়নি</div>';
      };

      renderList('');
      input?.focus();
      input?.addEventListener('input', () => renderList(input.value));
      listEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.tb-cmd-item');
        if (btn) {
          close();
          navigate(btn.dataset.route);
        }
      });
    },
  });
}

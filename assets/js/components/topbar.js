/* টপবার কম্পোনেন্ট — মেনু টগল, গ্লোবাল সার্চ, দ্রুত যোগ, থিম কাস্টমাইজার, নোটিফিকেশন ও প্রোফাইল */

import { ic } from '../core/icons.js';
import { esc, bn, formatDate } from '../core/format.js';
import { t } from '../core/i18n.js';
import { getThemeConfig } from '../core/theme.js';
import { getRoles, getCurrentRoleId, setPreviewRole } from '../core/permissions.js';
import { store } from '../core/store.js';

export function renderTopbar(container, { notifications = [], onMenuClick, onOpenCustomizer, onOpenCommandPalette } = {}) {
  if (!container) return;
  const cfg = getThemeConfig()?.topbar || {};
  const unreadCount = notifications.filter((n) => !n.read).length;
  const roles = getRoles();
  const currentRoleId = getCurrentRoleId();

  container.innerHTML = `
    <div class="tb-topbar-left">
      <button type="button" class="tb-topbar-menu-btn" id="tb-mob-menu-btn" aria-label="নেভিগেশন মেনু খুলুন">
        ${ic('menu')}
      </button>
      <a href="#/dashboard" class="tb-topbar-mob-brand">
        <img src="../assets/img/logo-icon.png" alt="তাইয়্যিব বাজার">
        <span>${esc(t('brand.name', 'তাইয়্যিব বাজার'))}</span>
      </a>
      ${cfg.showSearch !== false ? `
        <div class="tb-topbar-search">
          ${ic('search', 'tb-topbar-search-ic tb-ic--sm')}
          <input type="search" id="tb-global-search" class="tb-topbar-search-input"
                 placeholder="${esc(t('topbar.searchPlaceholder', 'পণ্য, অর্ডার, গ্রাহক বা পেজ খুঁজুন…'))}"
                 aria-label="ড্যাশবোর্ড সার্চ">
          <kbd class="tb-topbar-kbd">Ctrl+K</kbd>
        </div>
        <button type="button" class="tb-topbar-search-trigger" id="tb-mob-search-btn" aria-label="সার্চ খুলুন">
          ${ic('search')}
        </button>
      ` : ''}
    </div>

    <div class="tb-topbar-right">
      ${cfg.showQuickAdd !== false ? `
        <div class="tb-pop-wrap">
          <button type="button" class="tb-topbar-btn-pill tb-topbar-btn-pill--accent" id="tb-quick-add-btn"
                  aria-haspopup="true" aria-expanded="false" aria-label="দ্রুত যোগ করুন">
            ${ic('plus', 'tb-ic--sm')}
            <span>${esc(t('topbar.quickAdd', 'দ্রুত যোগ'))}</span>
          </button>
          <div class="tb-pop-menu" id="tb-quick-add-menu" hidden>
            <div class="tb-pop-head"><span>দ্রুত তৈরি করুন</span></div>
            <a href="#/products/new" class="tb-pop-item">${ic('package', 'tb-ic--sm')} <span>নতুন পণ্য</span></a>
            <a href="#/orders" class="tb-pop-item">${ic('clipboard-list', 'tb-ic--sm')} <span>অর্ডার দেখুন</span></a>
            <a href="#/coupons" class="tb-pop-item">${ic('ticket-percent', 'tb-ic--sm')} <span>নতুন কুপন</span></a>
            <a href="#/homepage" class="tb-pop-item">${ic('image', 'tb-ic--sm')} <span>নতুন ব্যানার</span></a>
            <a href="#/inventory" class="tb-pop-item">${ic('warehouse', 'tb-ic--sm')} <span>স্টক আপডেট</span></a>
          </div>
        </div>
      ` : ''}

      ${cfg.showThemeBtn !== false ? `
        <button type="button" class="tb-topbar-btn-pill" id="tb-theme-btn" aria-label="থিম কাস্টমাইজার খুলুন">
          ${ic('settings', 'tb-ic--sm')}
          <span>${esc(t('topbar.theme', 'থিম'))}</span>
        </button>
      ` : ''}

      ${cfg.showNotifications !== false ? `
        <div class="tb-pop-wrap">
          <button type="button" class="tb-icon-btn" id="tb-notif-btn"
                  aria-label="নোটিফিকেশন (${bn(unreadCount)}টি অপঠিত)"
                  aria-haspopup="true" aria-expanded="false">
            ${ic('bell')}
            ${unreadCount > 0 ? `<span class="tb-icon-btn-dot">${bn(unreadCount)}</span>` : ''}
          </button>
          <div class="tb-pop-menu" id="tb-notif-menu" hidden style="min-width:300px;">
            <div class="tb-pop-head">
              <span>সাম্প্রতিক বিজ্ঞপ্তি</span>
              <a href="#/notifications" style="font-size:12px;color:var(--g);">সব দেখুন</a>
            </div>
            ${notifications.slice(0, 5).map((n) => `
              <a href="#${esc(n.route || '/notifications')}" class="tb-pop-item" style="align-items:flex-start;">
                ${ic(n.type === 'stock' ? 'alert-triangle' : n.type === 'payment' ? 'credit-card' : 'bell', 'tb-ic--sm')}
                <div style="min-width:0;flex:1;">
                  <div style="font-weight:${n.read ? '500' : '700'};font-size:13px;">${esc(n.title)}</div>
                  <div class="tb-muted" style="font-size:12px;">${esc(n.message)}</div>
                  <div class="tb-muted" style="font-size:11px;">${esc(formatDate(n.created_at, true))}</div>
                </div>
              </a>
            `).join('') || '<div class="tb-muted" style="padding:12px;font-size:13px;">কোনো বিজ্ঞপ্তি নেই</div>'}
          </div>
        </div>
      ` : ''}

      ${cfg.showProfile !== false ? `
        <div class="tb-pop-wrap">
          <button type="button" class="tb-profile-chip" id="tb-profile-btn" aria-haspopup="true" aria-expanded="false" aria-label="অ্যাডমিন প্রোফাইল">
            <span class="tb-profile-avatar">তা</span>
            <span class="tb-profile-name">তানভীর</span>
            ${ic('chevron-down', 'tb-ic--sm')}
          </button>
          <div class="tb-pop-menu" id="tb-profile-menu" hidden style="min-width:250px;">
            <div class="tb-pop-head"><span>অ্যাডমিন প্রোফাইল</span></div>
            <div style="padding:8px 12px;">
              <label for="tb-role-preview-select" class="tb-muted" style="display:block;font-size:12px;margin-bottom:4px;">
                রোল প্রিভিউ (ডেমো অনুমতি পরীক্ষা)
              </label>
              <select id="tb-role-preview-select" style="width:100%;padding:6px 8px;border:1px solid var(--bd);border-radius:var(--r-sm);background:var(--surface-2);">
                ${roles.map((r) => `<option value="${esc(r.id)}" ${r.id === currentRoleId ? 'selected' : ''}>${esc(r.label || r.name)}</option>`).join('')}
              </select>
            </div>
            <a href="#/components" class="tb-pop-item">${ic('layers', 'tb-ic--sm')} <span>কম্পোনেন্ট গাইড</span></a>
            <a href="#/admins" class="tb-pop-item">${ic('shield-check', 'tb-ic--sm')} <span>অ্যাডমিন ও রোল</span></a>
            <a href="#/settings" class="tb-pop-item">${ic('settings-2', 'tb-ic--sm')} <span>ওয়েবসাইট সেটিংস</span></a>
          </div>
        </div>
      ` : ''}
    </div>

    <div id="tb-mob-search-ov" class="tb-mob-search-ov" hidden>
      ${ic('search', 'tb-ic--sm')}
      <input type="search" id="tb-mob-search-input" class="tb-topbar-search-input" style="padding-left:12px;"
             placeholder="পণ্য, অর্ডার বা পেজ খুঁজুন…" aria-label="মোবাইল সার্চ">
      <button type="button" class="tb-icon-btn" id="tb-mob-search-close" aria-label="সার্চ বন্ধ করুন">
        ${ic('x')}
      </button>
    </div>
  `;

  // ড্রপডাউন ও বাটন ইভেন্ট
  const closeAllMenus = () => {
    container.querySelectorAll('.tb-pop-menu').forEach((m) => (m.hidden = true));
    container.querySelectorAll('[aria-expanded="true"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  };

  const wireDropdown = (btnId, menuId) => {
    const btn = container.querySelector(`#${btnId}`);
    const menu = container.querySelector(`#${menuId}`);
    if (!btn || !menu) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = menu.hidden;
      closeAllMenus();
      menu.hidden = !willOpen;
      btn.setAttribute('aria-expanded', String(willOpen));
    });
  };

  wireDropdown('tb-quick-add-btn', 'tb-quick-add-menu');
  wireDropdown('tb-notif-btn', 'tb-notif-menu');
  wireDropdown('tb-profile-btn', 'tb-profile-menu');

  container.querySelector('#tb-mob-menu-btn')?.addEventListener('click', () => {
    if (typeof onMenuClick === 'function') onMenuClick();
  });

  container.querySelector('#tb-theme-btn')?.addEventListener('click', () => {
    if (typeof onOpenCustomizer === 'function') onOpenCustomizer();
  });

  const globalSearch = container.querySelector('#tb-global-search');
  globalSearch?.addEventListener('focus', () => {
    if (typeof onOpenCommandPalette === 'function') {
      globalSearch.blur();
      onOpenCommandPalette();
    }
  });

  const mobOv = container.querySelector('#tb-mob-search-ov');
  const mobInput = container.querySelector('#tb-mob-search-input');
  container.querySelector('#tb-mob-search-btn')?.addEventListener('click', () => {
    if (typeof onOpenCommandPalette === 'function') {
      onOpenCommandPalette();
      return;
    }
    if (mobOv) {
      mobOv.hidden = false;
      mobInput?.focus();
    }
  });
  container.querySelector('#tb-mob-search-close')?.addEventListener('click', () => {
    if (mobOv) mobOv.hidden = true;
  });

  container.querySelector('#tb-role-preview-select')?.addEventListener('change', (e) => {
    const val = e.target.value;
    const roleObj = roles.find((r) => r.id === val);
    store.set('preview_role_label', roleObj?.label || roleObj?.name || val);
    setPreviewRole(val);
    closeAllMenus();
  });

  document.addEventListener('click', closeAllMenus);
}

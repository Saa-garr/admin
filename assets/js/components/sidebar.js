/* সাইডবার কম্পোনেন্ট — menu.json থেকে নেভিগেশন রেন্ডার, কোলাপ্স, ব্যাজ ও রেসপনসিভ ড্রয়ার */

import { ic } from '../core/icons.js';
import { esc, bn } from '../core/format.js';
import { t } from '../core/i18n.js';
import { store } from '../core/store.js';
import { hasPermission } from '../core/permissions.js';
import { getThemeConfig } from '../core/theme.js';

let menuData = null;

export async function loadMenuConfig() {
  const custom = store.get('menu_config');
  if (custom && Array.isArray(custom.groups)) {
    menuData = custom;
    return menuData;
  }
  try {
    const res = await fetch('./data/menu.json');
    menuData = await res.json();
  } catch (e) {
    menuData = { groups: [] };
  }
  return menuData;
}

export function getMenuConfig() {
  return menuData;
}

export function saveMenuConfig(next) {
  menuData = next;
  store.set('menu_config', next);
  store.emit('menu_changed', next);
}

export async function resetMenuConfig() {
  store.remove('menu_config');
  menuData = null;
  await loadMenuConfig();
  store.emit('menu_changed', menuData);
  return menuData;
}

export function renderSidebar(container, { currentRoute = '/dashboard', badges = {} } = {}) {
  if (!container || !menuData) return;

  const collapsedGroups = store.get('sb_collapsed_groups', {});
  const isMini = store.get('sb_mini', getThemeConfig()?.layout?.sidebar === 'mini');
  const roleLabel = store.get('preview_role_label', 'সুপার অ্যাডমিন');

  container.classList.toggle('is-mini', Boolean(isMini));

  const groupsHtml = (menuData.groups || [])
    .filter((g) => g.visible !== false)
    .map((group) => {
      const visibleItems = (group.items || []).filter(
        (item) => item.visible !== false && hasPermission(item.permission)
      );
      if (!visibleItems.length) return '';

      const isCollapsed = Boolean(collapsedGroups[group.id]);
      const itemsHtml = visibleItems
        .map((item) => {
          const isActive =
            currentRoute === item.route ||
            (item.route !== '/dashboard' && currentRoute.startsWith(item.route + '/'));
          const labelText = t(`menu.${item.id}`, item.label);
          const badgeVal = item.badgeKey ? badges[item.badgeKey] : 0;
          const badgeHtml =
            badgeVal > 0
              ? `<span class="tb-sb-badge tb-sb-badge--${esc(item.badgeType || 'gold')}">${bn(badgeVal)}</span>`
              : '';

          return `
            <li>
              <a href="#${esc(item.route)}"
                 class="tb-sb-item${isActive ? ' is-active' : ''}"
                 data-route="${esc(item.route)}"
                 data-tooltip="${esc(labelText)}"
                 ${isActive ? 'aria-current="page"' : ''}>
                ${ic(item.icon)}
                <span class="tb-sb-item-label">${esc(labelText)}</span>
                ${badgeHtml}
              </a>
            </li>`;
        })
        .join('');

      return `
        <div class="tb-sb-group${isCollapsed ? ' is-collapsed' : ''}" data-group-id="${esc(group.id)}">
          <button type="button" class="tb-sb-group-btn" aria-expanded="${!isCollapsed}">
            <span>${esc(group.label)}</span>
            ${ic('chevron-down', 'tb-sb-group-chev')}
          </button>
          <ul class="tb-sb-list">${itemsHtml}</ul>
        </div>`;
    })
    .join('');

  container.innerHTML = `
    <div class="tb-sb-head">
      <a href="#/dashboard" class="tb-sb-brand">
        <img src="../assets/img/logo.jpg" alt="তাইয়্যিব বাজার" class="tb-sb-logo-full">
        <img src="../assets/img/logo-icon.png" alt="তাইয়্যিব বাজার" class="tb-sb-logo-mini">
        <span class="tb-sb-brand-txt">
          <span class="tb-sb-brand-name">${esc(t('brand.name', 'তাইয়্যিব বাজার'))}</span>
          <span class="tb-sb-brand-sub">${esc(t('brand.subtitle', 'অ্যাডমিন প্যানেল'))}</span>
        </span>
      </a>
      <button type="button" class="tb-sb-collapse" id="tb-sb-collapse-btn"
              aria-label="${isMini ? 'সাইডবার বড় করুন' : 'সাইডবার ছোট করুন'}"
              title="${isMini ? 'সাইডবার বড় করুন' : 'সাইডবার ছোট করুন'}">
        ${ic(isMini ? 'chevrons-right' : 'chevrons-left')}
      </button>
    </div>

    <nav class="tb-sb-nav" aria-label="সাইডবার মেনু">
      ${groupsHtml}
    </nav>

    <div class="tb-sb-foot">
      <div class="tb-sb-user">
        <div class="tb-sb-avatar" aria-hidden="true">তা</div>
        <div class="tb-sb-user-meta">
          <div class="tb-sb-user-name">তানভীর আহমেদ</div>
          <div class="tb-sb-user-role">${esc(roleLabel)}</div>
        </div>
      </div>
      <div class="tb-sb-foot-actions">
        <a href="../index.html" target="_blank" rel="noopener" class="tb-sb-foot-btn" title="সাইট দেখুন">
          ${ic('external-link', 'tb-ic--sm')}
          <span>সাইট দেখুন</span>
        </a>
        <button type="button" class="tb-sb-foot-btn" id="tb-logout-btn" title="লগআউট">
          ${ic('log-out', 'tb-ic--sm')}
          <span>লগআউট</span>
        </button>
      </div>
    </div>
  `;
}

export function bindSidebarEvents(container, overlayEl, { onLogout } = {}) {
  if (!container) return;

  const closeDrawers = () => {
    container.classList.remove('is-mobile-open', 'is-drawer-open');
    overlayEl?.classList.remove('is-open');
    document.body.style.overflow = '';
  };

  container.addEventListener('click', (e) => {
    const collapseBtn = e.target.closest('#tb-sb-collapse-btn');
    if (collapseBtn) {
      const next = !container.classList.contains('is-mini');
      container.classList.toggle('is-mini', next);
      store.set('sb_mini', next);
      collapseBtn.innerHTML = ic(next ? 'chevrons-right' : 'chevrons-left');
      collapseBtn.setAttribute('aria-label', next ? 'সাইডবার বড় করুন' : 'সাইডবার ছোট করুন');
      return;
    }

    const groupBtn = e.target.closest('.tb-sb-group-btn');
    if (groupBtn) {
      const groupEl = groupBtn.closest('.tb-sb-group');
      const gid = groupEl?.dataset.groupId;
      if (!gid) return;
      const collapsed = groupEl.classList.toggle('is-collapsed');
      groupBtn.setAttribute('aria-expanded', String(!collapsed));
      const map = store.get('sb_collapsed_groups', {});
      map[gid] = collapsed;
      store.set('sb_collapsed_groups', map);
      return;
    }

    const navItem = e.target.closest('.tb-sb-item');
    if (navItem && window.innerWidth < 1024) {
      closeDrawers();
      return;
    }

    if (e.target.closest('#tb-logout-btn') && typeof onLogout === 'function') {
      onLogout();
    }
  });

  overlayEl?.addEventListener('click', closeDrawers);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDrawers();
  });

  return {
    openDrawer() {
      if (window.innerWidth < 768) {
        container.classList.add('is-mobile-open');
      } else {
        container.classList.add('is-drawer-open');
      }
      overlayEl?.classList.add('is-open');
    },
    closeDrawers,
  };
}

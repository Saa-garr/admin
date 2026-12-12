/* ড্যাশবোর্ড Widget Manager ও Sidebar Manager (অধ্যায় ৫.২) */

import { api } from '../core/api.js';
import { store } from '../core/store.js';
import { ic, listIconNames } from '../core/icons.js';
import { esc } from '../core/format.js';
import { renderButton } from './button.js';
import { openOverlay } from './modal.js';
import { getMenuConfig, saveMenuConfig, resetMenuConfig } from './sidebar.js';
import { showToast } from './toast.js';

export async function openWidgetManager(onSaved = null) {
  const defaults = await api.list('widgets');
  let list = store.get('widgets_config');
  if (!Array.isArray(list) || !list.length) list = defaults;
  list = [...list].sort((a, b) => (a.order || 0) - (b.order || 0));

  openOverlay({
    title: 'ড্যাশবোর্ড Widget Manager',
    mode: 'drawer',
    size: 'md',
    bodyHtml: `
      <div class="tb-stack">
        <p class="tb-muted" style="font-size:13px;">টেনে উইজেটের ক্রম বদলান, চালু/বন্ধ করুন এবং কলাম আকার বাছাই করুন।</p>
        <div class="tb-sortable" id="tb-wm-list">
          ${list.map((w) => `
            <div class="tb-sort-item" data-sort-item data-wm-id="${esc(w.id)}">
              <div class="tb-row" style="gap:8px;flex:1;min-width:0;">
                <span class="tb-drag-handle">${ic('grip-vertical', 'tb-ic--sm')}</span>
                <label class="tb-check" style="min-height:28px;">
                  <input type="checkbox" data-wm-vis ${w.visible !== false ? 'checked' : ''}>
                  <span style="font-size:13px;font-weight:600;">${esc(w.title)}</span>
                </label>
              </div>
              <select class="tb-select" data-wm-cols style="width:92px;min-height:34px;padding:4px 6px;">
                <option value="12" ${w.cols === 12 ? 'selected' : ''}>পূর্ণ (১২)</option>
                <option value="8" ${w.cols === 8 ? 'selected' : ''}>৮ কলাম</option>
                <option value="6" ${w.cols === 6 ? 'selected' : ''}>৬ কলাম</option>
                <option value="4" ${w.cols === 4 ? 'selected' : ''}>৪ কলাম</option>
              </select>
            </div>`).join('')}
        </div>
      </div>`,
    footerHtml: `
      ${renderButton({ label: 'ডিফল্ট রিসেট', variant: 'outline', id: 'tb-wm-reset' })}
      ${renderButton({ label: 'সংরক্ষণ ও প্রয়োগ', variant: 'primary', icon: 'save', id: 'tb-wm-save' })}`,
    onMount: (ov, close) => {
      const wrap = ov.querySelector('#tb-wm-list');
      if (window.Sortable && wrap) window.Sortable.create(wrap);

      ov.querySelector('#tb-wm-reset')?.addEventListener('click', () => {
        store.remove('widgets_config');
        close();
        showToast('উইজেট ডিফল্টে ফিরেছে');
        if (onSaved) onSaved();
      });

      ov.querySelector('#tb-wm-save')?.addEventListener('click', () => {
        const next = [...wrap.querySelectorAll('[data-wm-id]')].map((row, idx) => {
          const orig = list.find((x) => x.id === row.dataset.wmId);
          return {
            ...orig,
            visible: row.querySelector('[data-wm-vis]').checked,
            cols: Number(row.querySelector('[data-wm-cols]').value || 12),
            order: idx + 1,
          };
        });
        store.set('widgets_config', next);
        close();
        showToast('উইজেট লেআউট সংরক্ষিত হয়েছে');
        if (onSaved) onSaved();
      });
    },
  });
}

export function openIconPicker(currentIcon, onSelect) {
  const icons = listIconNames();
  openOverlay({
    title: 'Lucide আইকন বাছাই করুন',
    size: 'md',
    bodyHtml: `
      <div class="tb-stack">
        <input type="search" id="tb-ic-search" class="tb-input" placeholder="আইকনের নাম খুঁজুন (যেমন: package, truck)…">
        <div id="tb-ic-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;max-height:320px;overflow-y:auto;">
          ${icons.map((name) => `
            <button type="button" class="tb-card tb-card--compact" data-pick-ic="${esc(name)}"
                    style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px;border-color:${name === currentIcon ? 'var(--gold)' : 'var(--bd)'};">
              ${ic(name)}
              <span style="font-size:11px;word-break:break-all;">${esc(name)}</span>
            </button>`).join('')}
        </div>
      </div>`,
    onMount: (ov, close) => {
      const sIn = ov.querySelector('#tb-ic-search');
      const grid = ov.querySelector('#tb-ic-grid');
      sIn?.addEventListener('input', () => {
        const q = sIn.value.trim().toLowerCase();
        grid.querySelectorAll('[data-pick-ic]').forEach((btn) => {
          btn.style.display = btn.dataset.pickIc.includes(q) ? '' : 'none';
        });
      });
      grid.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-pick-ic]');
        if (btn) {
          onSelect(btn.dataset.pickIc);
          close();
        }
      });
    },
  });
}

export function renderSidebarManagerHtml() {
  const menu = getMenuConfig() || { groups: [] };
  return `
    <div class="tb-stack">
      <div class="tb-between">
        <p class="tb-muted" style="font-size:12.5px;">মেনু গ্রুপ ও আইটেম দেখান/লুকান, নাম বা আইকন বদলান।</p>
        ${renderButton({ label: 'মেনু রিসেট', variant: 'outline', size: 'sm', id: 'tb-sm-reset' })}
      </div>
      <div class="tb-stack" id="tb-sm-groups" style="gap:10px;">
        ${(menu.groups || []).map((g) => `
          <div class="tb-card tb-card--compact tb-stack" data-sm-group="${esc(g.id)}" style="gap:8px;">
            <div class="tb-between">
              <input type="text" class="tb-input" data-sm-glabel value="${esc(g.label)}" style="min-height:34px;font-weight:700;width:160px;">
              <label class="tb-toggle" style="min-height:28px;"><input type="checkbox" data-sm-gvis ${g.visible !== false ? 'checked' : ''}><span class="tb-toggle-track"></span></label>
            </div>
            <div class="tb-sortable" data-sm-items>
              ${(g.items || []).map((it) => `
                <div class="tb-sort-item" data-sort-item data-sm-item="${esc(it.id)}" style="padding:6px 8px;">
                  <div class="tb-row" style="gap:6px;flex:1;min-width:0;">
                    <span class="tb-drag-handle">${ic('grip-vertical', 'tb-ic--sm')}</span>
                    <button type="button" class="tb-btn-ic" data-sm-ic-btn="${esc(it.id)}" data-ic-val="${esc(it.icon)}" title="আইকন বদলান" style="width:32px;height:32px;min-width:32px;">
                      ${ic(it.icon, 'tb-ic--sm')}
                    </button>
                    <input type="text" class="tb-input" data-sm-ilabel value="${esc(it.label)}" style="min-height:32px;padding:4px 8px;">
                  </div>
                  <input type="checkbox" data-sm-ivis ${it.visible !== false ? 'checked' : ''} aria-label="দৃশ্যমান">
                </div>`).join('')}
            </div>
          </div>`).join('')}
      </div>
      ${renderButton({ label: 'মেনু পরিবর্তন সংরক্ষণ', variant: 'dark', full: true, id: 'tb-sm-save' })}
    </div>`;
}

export function bindSidebarManager(root) {
  if (window.Sortable) {
    root.querySelectorAll('[data-sm-items]').forEach((el) => window.Sortable.create(el));
  }
  root.addEventListener('click', async (e) => {
    const icBtn = e.target.closest('[data-sm-ic-btn]');
    if (icBtn) {
      openIconPicker(icBtn.dataset.icVal, (picked) => {
        icBtn.dataset.icVal = picked;
        icBtn.innerHTML = ic(picked, 'tb-ic--sm');
      });
      return;
    }
    if (e.target.closest('#tb-sm-reset')) {
      await resetMenuConfig();
      showToast('সাইডবার মেনু ডিফল্টে ফিরেছে');
      return;
    }
    if (e.target.closest('#tb-sm-save')) {
      const orig = getMenuConfig();
      const nextGroups = [...root.querySelectorAll('[data-sm-group]')].map((gEl) => {
        const gid = gEl.dataset.smGroup;
        const origG = orig.groups.find((x) => x.id === gid);
        const items = [...gEl.querySelectorAll('[data-sm-item]')].map((iEl) => {
          const iid = iEl.dataset.smItem;
          const origI = origG.items.find((x) => x.id === iid);
          return {
            ...origI,
            label: iEl.querySelector('[data-sm-ilabel]').value.trim() || origI.label,
            icon: iEl.querySelector('[data-sm-ic-btn]').dataset.icVal || origI.icon,
            visible: iEl.querySelector('[data-sm-ivis]').checked,
          };
        });
        return {
          ...origG,
          label: gEl.querySelector('[data-sm-glabel]').value.trim() || origG.label,
          visible: gEl.querySelector('[data-sm-gvis]').checked,
          items,
        };
      });
      saveMenuConfig({ groups: nextGroups });
      showToast('সাইডবার মেনু সংরক্ষিত হয়েছে');
    }
  });
}

/* Theme Customizer (অধ্যায় ৫.১ — রং, ফন্ট, বাটন, আইকন, লেআউট, টেক্সট, মোড ও মেনু/উইজেট A to Z) */

import { applyTheme, getThemeConfig, getDefaultThemeConfig, resetTheme } from '../core/theme.js';
import { getCustomLabels } from '../core/i18n.js';
import { store } from '../core/store.js';
import { ic } from '../core/icons.js';
import { esc, bn } from '../core/format.js';
import { renderButton } from './button.js';
import { renderColorPicker, renderSelect, renderToggle, bindFormWidgets } from './form.js';
import { renderTabs, bindTabs } from './misc.js';
import { openOverlay } from './modal.js';
import { renderSidebarManagerHtml, bindSidebarManager, openWidgetManager } from './widget-manager.js';
import { showToast } from './toast.js';

export function openThemeCustomizer() {
  let activeTab = 'colors';

  const overlay = openOverlay({
    title: 'থিম ও লেআউট কাস্টমাইজার',
    mode: 'drawer',
    size: 'lg',
    bodyHtml: `<div class="tb-stack" id="tb-cust-root"></div>`,
    footerHtml: `
      ${renderButton({ label: 'রপ্তানি (JSON)', variant: 'outline', size: 'sm', icon: 'download', id: 'tb-cust-export' })}
      <label class="tb-btn tb-btn--outline tb-btn--sm" style="cursor:pointer;">
        ${ic('upload', 'tb-ic--sm')} <span>আমদানি</span>
        <input type="file" accept=".json" id="tb-cust-import" hidden>
      </label>
      ${renderButton({ label: 'রিসেট', variant: 'danger-outline', size: 'sm', icon: 'rotate-ccw', id: 'tb-cust-reset' })}
      ${renderButton({ label: 'বন্ধ করুন', variant: 'primary', size: 'sm', attrs: 'data-close-overlay' })}
    `,
    onMount: (ov) => {
      const rootEl = ov.querySelector('#tb-cust-root');

      function renderBody() {
        const cfg = JSON.parse(JSON.stringify(getThemeConfig()));
        const colors = cfg.colors || {};
        const font = cfg.font || {};
        const btn = cfg.button || {};
        const iconCfg = cfg.icon || {};
        const layout = cfg.layout || {};
        const topbar = cfg.topbar || {};
        const footer = cfg.footer || {};
        const labels = getCustomLabels();

        rootEl.innerHTML = `
          <div class="tb-between" style="background:var(--surface-2);padding:10px 14px;border-radius:var(--r-md);">
            <span style="font-weight:600;font-size:14px;">থিম মোড (লাইট / ডার্ক)</span>
            <div class="tb-row">
              <button type="button" class="tb-btn tb-btn--sm ${cfg.mode !== 'dark' ? 'tb-btn--dark' : 'tb-btn--outline'}" data-set-mode="light">${ic('sun', 'tb-ic--sm')} লাইট</button>
              <button type="button" class="tb-btn tb-btn--sm ${cfg.mode === 'dark' ? 'tb-btn--dark' : 'tb-btn--outline'}" data-set-mode="dark">${ic('moon', 'tb-ic--sm')} ডার্ক</button>
            </div>
          </div>

          <div id="tb-cust-tabs"></div>

          <div id="tb-cust-panel" class="tb-stack">
            ${activeTab === 'colors' ? `
              <div class="tb-form-row">
                ${renderColorPicker({ label: 'প্রধান সবুজ (--g)', name: 'c_g', value: colors['--g'] || '#14573a', token: '--g' })}
                ${renderColorPicker({ label: 'দ্বিতীয় সবুজ (--g2)', name: 'c_g2', value: colors['--g2'] || '#2e9b4f', token: '--g2' })}
                ${renderColorPicker({ label: 'অ্যাকসেন্ট সোনালি (--gold)', name: 'c_gold', value: colors['--gold'] || '#c8940f', token: '--gold' })}
                ${renderColorPicker({ label: 'সাইডবার রং (--sb-bg)', name: 'c_sb', value: colors['--sb-bg'] || '#0f2a1e', token: '--sb-bg' })}
                ${renderColorPicker({ label: 'পেজ ব্যাকগ্রাউন্ড (--bg)', name: 'c_bg', value: colors['--bg'] || '#f7f9f4', token: '--bg' })}
                ${renderColorPicker({ label: 'ত্রুটি/বিপদ (--err)', name: 'c_err', value: colors['--err'] || '#d9381e', token: '--err' })}
              </div>
              <div>${renderButton({ label: 'রং ডিফল্টে ফিরুন', variant: 'outline', size: 'sm', id: 'tb-reset-colors' })}</div>
            ` : activeTab === 'font' ? `
              ${renderSelect({
                label: 'ফন্ট পরিবার',
                name: 'font_family',
                value: font.family || 'Hind Siliguri',
                options: ['Hind Siliguri', 'Noto Sans Bengali', 'System'],
              })}
              <div class="tb-field">
                <label class="tb-label">বেস ফন্ট সাইজ: <strong id="tb-fs-val">${bn(font.baseSize || 15)}px</strong></label>
                <input type="range" min="13" max="18" step="1" name="font_size" value="${font.baseSize || 15}">
              </div>
              ${renderSelect({
                label: 'শিরোনামের ওজন',
                name: 'head_weight',
                value: String(font.headWeight || 700),
                options: [{ value: '600', label: 'SemiBold (৬০০)' }, { value: '700', label: 'Bold (৭০০)' }],
              })}
            ` : activeTab === 'button' ? `
              <div class="tb-field">
                <label class="tb-label">বাটন গোলাকৃতি (Radius): <strong id="tb-br-val">${bn(btn.radius ?? 8)}px</strong></label>
                <input type="range" min="0" max="24" step="1" name="btn_radius" value="${btn.radius ?? 8}">
              </div>
              <div class="tb-form-row">
                ${renderSelect({
                  label: 'বাটনের আকার',
                  name: 'btn_size',
                  value: btn.size || 'md',
                  options: [{ value: 'sm', label: 'ছোট (S)' }, { value: 'md', label: 'মাঝারি (M)' }, { value: 'lg', label: 'বড় (L)' }],
                })}
                ${renderColorPicker({ label: 'প্রধান বাটনের রং', name: 'btn_color', value: btn.primaryColor || '#c8940f' })}
              </div>
              <div class="tb-preview-box tb-row">
                ${renderButton({ label: 'প্রাইমারি প্রিভিউ', variant: 'primary' })}
                ${renderButton({ label: 'সবুজ প্রিভিউ', variant: 'dark' })}
                ${renderButton({ label: 'আউটলাইন', variant: 'outline' })}
              </div>
            ` : activeTab === 'icon' ? `
              <div class="tb-field">
                <label class="tb-label">আইকন সাইজ: <strong>${bn(iconCfg.size || 20)}px</strong></label>
                <input type="range" min="16" max="24" step="1" name="ic_size" value="${iconCfg.size || 20}">
              </div>
              ${renderSelect({
                label: 'Stroke Width',
                name: 'ic_stroke',
                value: String(iconCfg.stroke || 2),
                options: [{ value: '1.5', label: '১.৫ (পাতলা)' }, { value: '2', label: '২.০ (ডিফল্ট)' }, { value: '2.5', label: '২.৫ (মোটা)' }],
              })}
              <div class="tb-card tb-card--compact">
                <p class="tb-muted" style="font-size:13px;margin-bottom:8px;">প্রতিটি মেনু আইটেমের আইকন ও নাম বদলাতে "মেনু" ট্যাবে যান বা নিচে ক্লিক করুন।</p>
                ${renderButton({ label: 'মেনু ও আইকন ম্যানেজার খুলুন', variant: 'outline', size: 'sm', id: 'tb-goto-menu-tab' })}
              </div>
            ` : activeTab === 'layout' ? `
              <div class="tb-form-row">
                ${renderSelect({
                  label: 'সাইডবার অবস্থা',
                  name: 'lay_sb',
                  value: store.get('sb_mini') ? 'mini' : 'expanded',
                  options: [{ value: 'expanded', label: 'খোলা (২৬৪px)' }, { value: 'mini', label: 'ছোট আইকন-মোড (৭২px)' }],
                })}
                ${renderSelect({
                  label: 'সাইডবার অবস্থান',
                  name: 'lay_side',
                  value: layout.sidebarSide || 'left',
                  options: [{ value: 'left', label: 'বাম পাশে' }, { value: 'right', label: 'ডান পাশে' }],
                })}
                ${renderSelect({
                  label: 'টেবিল ঘনত্ব (Density)',
                  name: 'lay_density',
                  value: layout.density || 'comfortable',
                  options: [{ value: 'comfortable', label: 'আরামদায়ক (৫৬px)' }, { value: 'compact', label: 'কম্প্যাক্ট (৪০px)' }],
                })}
                ${renderSelect({
                  label: 'কনটেন্ট প্রস্থ',
                  name: 'lay_width',
                  value: layout.contentWidth || 'full',
                  options: [{ value: 'full', label: 'পূর্ণ প্রস্থ' }, { value: 'boxed', label: 'সীমিত (১২০০px)' }],
                })}
              </div>
              <div class="tb-form-row">
                <div class="tb-field">
                  <label class="tb-label">কার্ড Radius: <strong>${bn(layout.cardRadius ?? 12)}px</strong></label>
                  <input type="range" min="0" max="24" step="1" name="lay_crad" value="${layout.cardRadius ?? 12}">
                </div>
                ${renderSelect({
                  label: 'কার্ড ছায়া',
                  name: 'lay_cshadow',
                  value: layout.cardShadow || 'soft',
                  options: [{ value: 'none', label: 'ছায়া নেই' }, { value: 'soft', label: 'হালকা সবুজাভ' }, { value: 'strong', label: 'গভীর' }],
                })}
              </div>
              <div class="tb-card tb-card--compact tb-stack" style="gap:6px;">
                <strong>টপবার ও ফুটার দৃশ্যমানতা</strong>
                <div class="tb-grid-2">
                  ${renderToggle({ label: 'টপবার সার্চ', name: 'tb_search', checked: topbar.showSearch !== false })}
                  ${renderToggle({ label: 'দ্রুত যোগ বাটন', name: 'tb_quick', checked: topbar.showQuickAdd !== false })}
                  ${renderToggle({ label: 'বিজ্ঞপ্তি ঘন্টা', name: 'tb_notif', checked: topbar.showNotifications !== false })}
                  ${renderToggle({ label: 'ফুটার দেখান', name: 'ft_vis', checked: footer.visible !== false })}
                </div>
              </div>
              ${renderButton({ label: 'ড্যাশবোর্ড Widget Manager খুলুন', variant: 'dark', icon: 'layout-dashboard', id: 'tb-open-wm-btn' })}
            ` : activeTab === 'labels' ? `
              <div class="tb-stack" style="gap:8px;">
                <p class="tb-muted" style="font-size:12.5px;">ড্যাশবোর্ডের যেকোনো লেবেল ও ফুটার টেক্সট সরাসরি এডিট করুন।</p>
                ${Object.entries(labels).slice(0, 12).map(([k, v]) => `
                  <div class="tb-form-row" style="align-items:center;">
                    <span class="tb-mono tb-muted" style="font-size:12px;">${esc(k)}</span>
                    <input type="text" class="tb-input" data-label-key="${esc(k)}" value="${esc(v)}" style="min-height:36px;">
                  </div>`).join('')}
                ${renderButton({ label: 'টেক্সট পরিবর্তন প্রয়োগ করুন', variant: 'primary', size: 'sm', id: 'tb-save-labels-btn' })}
              </div>
            ` : renderSidebarManagerHtml()}
          </div>
        `;

        const tabsEl = rootEl.querySelector('#tb-cust-tabs');
        tabsEl.innerHTML = renderTabs({
          activeId: activeTab,
          tabs: [
            { id: 'colors', label: 'রং' },
            { id: 'font', label: 'ফন্ট' },
            { id: 'button', label: 'বাটন' },
            { id: 'icon', label: 'আইকন' },
            { id: 'layout', label: 'লেআউট' },
            { id: 'labels', label: 'টেক্সট' },
            { id: 'menu', label: 'মেনু' },
          ],
        });
        bindTabs(tabsEl, (id) => { activeTab = id; renderBody(); });
        bindFormWidgets(rootEl);
        if (activeTab === 'menu') bindSidebarManager(rootEl);

        // লাইভ পরিবর্তন হ্যান্ডলার
        rootEl.querySelectorAll('[data-set-mode]').forEach((b) => {
          b.addEventListener('click', () => {
            applyTheme({ ...getThemeConfig(), mode: b.dataset.setMode });
            renderBody();
          });
        });

        rootEl.querySelectorAll('[data-token]').forEach((inp) => {
          inp.addEventListener('input', () => {
            const cur = getThemeConfig();
            applyTheme({ ...cur, colors: { ...(cur.colors || {}), [inp.dataset.token]: inp.value } });
          });
        });

        rootEl.querySelector('#tb-reset-colors')?.addEventListener('click', () => {
          const def = getDefaultThemeConfig();
          applyTheme({ ...getThemeConfig(), colors: def.colors });
          renderBody();
          showToast('রং ডিফল্টে ফিরেছে');
        });

        rootEl.querySelector('[name="font_family"]')?.addEventListener('change', (e) => {
          const cur = getThemeConfig();
          applyTheme({ ...cur, font: { ...cur.font, family: e.target.value } });
        });
        rootEl.querySelector('[name="font_size"]')?.addEventListener('input', (e) => {
          const cur = getThemeConfig();
          applyTheme({ ...cur, font: { ...cur.font, baseSize: Number(e.target.value) } });
          rootEl.querySelector('#tb-fs-val').textContent = `${bn(e.target.value)}px`;
        });
        rootEl.querySelector('[name="head_weight"]')?.addEventListener('change', (e) => {
          const cur = getThemeConfig();
          applyTheme({ ...cur, font: { ...cur.font, headWeight: Number(e.target.value) } });
        });

        rootEl.querySelector('[name="btn_radius"]')?.addEventListener('input', (e) => {
          const cur = getThemeConfig();
          applyTheme({ ...cur, button: { ...cur.button, radius: Number(e.target.value) } });
          rootEl.querySelector('#tb-br-val').textContent = `${bn(e.target.value)}px`;
        });
        rootEl.querySelector('[name="btn_size"]')?.addEventListener('change', (e) => {
          const cur = getThemeConfig();
          applyTheme({ ...cur, button: { ...cur.button, size: e.target.value } });
        });
        rootEl.querySelector('[name="btn_color"]')?.addEventListener('change', (e) => {
          const cur = getThemeConfig();
          applyTheme({ ...cur, button: { ...cur.button, primaryColor: e.target.value } });
        });

        rootEl.querySelector('[name="ic_size"]')?.addEventListener('input', (e) => {
          const cur = getThemeConfig();
          applyTheme({ ...cur, icon: { ...cur.icon, size: Number(e.target.value) } });
        });
        rootEl.querySelector('[name="ic_stroke"]')?.addEventListener('change', (e) => {
          const cur = getThemeConfig();
          applyTheme({ ...cur, icon: { ...cur.icon, stroke: Number(e.target.value) } });
        });
        rootEl.querySelector('#tb-goto-menu-tab')?.addEventListener('click', () => { activeTab = 'menu'; renderBody(); });

        rootEl.querySelector('[name="lay_sb"]')?.addEventListener('change', (e) => {
          const isMini = e.target.value === 'mini';
          store.set('sb_mini', isMini);
          const cur = getThemeConfig();
          applyTheme({ ...cur, layout: { ...cur.layout, sidebar: e.target.value } });
        });
        rootEl.querySelector('[name="lay_side"]')?.addEventListener('change', (e) => {
          const cur = getThemeConfig();
          applyTheme({ ...cur, layout: { ...cur.layout, sidebarSide: e.target.value } });
        });
        rootEl.querySelector('[name="lay_density"]')?.addEventListener('change', (e) => {
          const cur = getThemeConfig();
          applyTheme({ ...cur, layout: { ...cur.layout, density: e.target.value } });
        });
        rootEl.querySelector('[name="lay_width"]')?.addEventListener('change', (e) => {
          const cur = getThemeConfig();
          applyTheme({ ...cur, layout: { ...cur.layout, contentWidth: e.target.value } });
        });
        rootEl.querySelector('[name="lay_crad"]')?.addEventListener('input', (e) => {
          const cur = getThemeConfig();
          applyTheme({ ...cur, layout: { ...cur.layout, cardRadius: Number(e.target.value) } });
        });
        rootEl.querySelector('[name="lay_cshadow"]')?.addEventListener('change', (e) => {
          const cur = getThemeConfig();
          applyTheme({ ...cur, layout: { ...cur.layout, cardShadow: e.target.value } });
        });

        ['tb_search', 'tb_quick', 'tb_notif', 'ft_vis'].forEach((nm) => {
          rootEl.querySelector(`[name="${nm}"]`)?.addEventListener('change', () => {
            const cur = getThemeConfig();
            applyTheme({
              ...cur,
              topbar: {
                ...cur.topbar,
                showSearch: rootEl.querySelector('[name="tb_search"]').checked,
                showQuickAdd: rootEl.querySelector('[name="tb_quick"]').checked,
                showNotifications: rootEl.querySelector('[name="tb_notif"]').checked,
              },
              footer: { visible: rootEl.querySelector('[name="ft_vis"]').checked },
            });
          });
        });

        rootEl.querySelector('#tb-open-wm-btn')?.addEventListener('click', () => {
          overlay.close();
          openWidgetManager(() => store.emit('data_changed', 'widgets'));
        });

        rootEl.querySelector('#tb-save-labels-btn')?.addEventListener('click', () => {
          const nextLabels = {};
          rootEl.querySelectorAll('[data-label-key]').forEach((inp) => {
            nextLabels[inp.dataset.labelKey] = inp.value;
          });
          const cur = getThemeConfig();
          applyTheme({ ...cur, labels: nextLabels });
          showToast('টেক্সট ও লেবেল আপডেট হয়েছে');
        });
      }

      renderBody();

      ov.querySelector('#tb-cust-export')?.addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(getThemeConfig(), null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tayyib-theme-config.json';
        a.click();
        URL.revokeObjectURL(url);
        showToast('থিম JSON ডাউনলোড হয়েছে');
      });

      ov.querySelector('#tb-cust-import')?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(reader.result);
            applyTheme(parsed);
            renderBody();
            showToast('থিম সফলভাবে আমদানি হয়েছে');
          } catch (err) {
            showToast('অবৈধ থিম JSON ফাইল', { type: 'err' });
          }
        };
        reader.readAsText(file);
      });

      ov.querySelector('#tb-cust-reset')?.addEventListener('click', () => {
        resetTheme();
        store.remove('sb_mini');
        renderBody();
        showToast('সমস্ত থিম ডিফল্টে ফিরে এসেছে');
      });
    },
  });
}

/* নেভিগেশন ও ফুটার ম্যানেজার (অধ্যায় ১০.১৫) */

import { api } from '../core/api.js';
import { ic } from '../core/icons.js';
import { esc, bn } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderPageHeader, renderTabs, bindTabs } from '../components/misc.js';
import { renderInput, renderTextarea, renderToggle, bindFormWidgets } from '../components/form.js';
import { openOverlay } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export async function mountNavigation(root) {
  let nav = await api.list('navigation');
  let activeTab = 'menu';

  root.querySelector('#tb-nav-head').innerHTML = renderPageHeader({
    title: 'নেভিগেশন ও ফুটার',
    subtitle: 'ওয়েবসাইটের হেডার মেনু, প্রচার-লেখা ও ফুটার লিংক নিয়ন্ত্রণ',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'নেভিগেশন ও ফুটার' }],
  });

  const bodyEl = root.querySelector('#tb-nav-body');

  function render() {
    const menu = nav.menu || [];
    const promo = nav.promo_bar || {};
    const footer = nav.footer || {};

    bodyEl.innerHTML = `
      <div id="tb-nav-tabs"></div>

      ${activeTab === 'menu' ? `
        <div class="tb-grid">
          <div class="tb-col-8">
            <div class="tb-card tb-stack">
              <div class="tb-between">
                <h2 class="tb-card-title">হেডার মেনু আইটেম (MENU — ড্র্যাগ করে ক্রম সাজান)</h2>
                ${renderButton({ label: 'নতুন মেনু যোগ', variant: 'primary', size: 'sm', icon: 'plus', id: 'tb-nav-add-item' })}
              </div>
              <div class="tb-sortable" id="tb-nav-menu-list">
                ${menu.map((m) => `
                  <div class="tb-sort-item" data-sort-item data-menu-id="${m.id}">
                    <div class="tb-row" style="gap:10px;flex:1;">
                      <span class="tb-drag-handle">${ic('grip-vertical', 'tb-ic--sm')}</span>
                      <div>
                        <div style="font-weight:700;">${esc(m.label)} ${m.new_tab ? ic('external-link', 'tb-ic--sm') : ''}</div>
                        <div class="tb-muted tb-mono" style="font-size:12px;">${esc(m.url)} ${m.children?.length ? `· সাব-মেনু: ${bn(m.children.length)}` : ''}</div>
                      </div>
                    </div>
                    <div class="tb-row" style="gap:6px;">
                      <label class="tb-toggle" style="min-height:30px;"><input type="checkbox" data-nav-tog="${m.id}" ${m.visible ? 'checked' : ''}><span class="tb-toggle-track"></span></label>
                      <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-nav-del="${m.id}" aria-label="মুছুন">${ic('trash-2', 'tb-ic--sm')}</button>
                    </div>
                  </div>`).join('')}
              </div>
            </div>
          </div>

          <div class="tb-col-4">
            <div class="tb-card tb-stack">
              <h3 class="tb-card-title">হেডার লাইভ প্রিভিউ</h3>
              <div style="background:var(--g);color:#fff;padding:10px 12px;border-radius:var(--r-md);display:flex;flex-wrap:wrap;gap:10px;font-size:13px;">
                ${menu.filter((m) => m.visible).map((m) => `<span>${esc(m.label)}</span>`).join('')}
              </div>
            </div>
          </div>
        </div>
      ` : activeTab === 'promo' ? `
        <form id="tb-promo-form" class="tb-card tb-stack">
          <!-- @csrf -->
          <h2 class="tb-card-title">হেডার প্রচার-লেখা (Announcement Bar)</h2>
          ${renderToggle({ label: 'প্রচার বার চালু রাখুন', name: 'enabled', checked: promo.enabled })}
          ${renderInput({ label: 'প্রচার বারের লেখা', name: 'text', value: promo.text || '' })}
          ${renderInput({ label: 'লিংক URL', name: 'link', value: promo.link || '' })}
          <div>${renderButton({ label: 'সংরক্ষণ করুন', variant: 'primary', icon: 'save', type: 'submit' })}</div>
        </form>
      ` : `
        <form id="tb-footer-form" class="tb-card tb-stack">
          <!-- @csrf -->
          <h2 class="tb-card-title">ফুটার কনফিগারেশন</h2>
          ${renderTextarea({ label: 'ফুটার বিবরণ', name: 'description', value: footer.description || '' })}
          <div class="tb-form-row">
            ${renderInput({ label: 'কপিরাইট লেখা', name: 'copyright', value: footer.copyright || '' })}
            ${renderInput({ label: 'নিউজলেটার শিরোনাম', name: 'newsletter_title', value: footer.newsletter_title || '' })}
          </div>
          ${renderToggle({ label: 'নিউজলেটার সেকশন দেখান', name: 'newsletter_enabled', checked: footer.newsletter_enabled !== false })}
          <div class="tb-preview-box">
            <div class="tb-muted" style="font-size:12px;margin-bottom:6px;">ফুটার প্রিভিউ</div>
            <p style="font-size:13px;">${esc(footer.description)}</p>
            <div class="tb-muted" style="font-size:12px;margin-top:8px;">${esc(footer.copyright)}</div>
          </div>
          <div>${renderButton({ label: 'ফুটার সংরক্ষণ', variant: 'primary', icon: 'save', type: 'submit' })}</div>
        </form>
      `}`;

    const tabsEl = bodyEl.querySelector('#tb-nav-tabs');
    tabsEl.innerHTML = renderTabs({
      activeId: activeTab,
      tabs: [
        { id: 'menu', label: 'হেডার মেনু', count: menu.length },
        { id: 'promo', label: 'হেডার প্রচার-লেখা' },
        { id: 'footer', label: 'ফুটার' },
      ],
    });
    bindTabs(tabsEl, (id) => { activeTab = id; render(); });

    const listEl = bodyEl.querySelector('#tb-nav-menu-list');
    if (window.Sortable && listEl) {
      window.Sortable.create(listEl, {
        onEnd: async () => {
          const ids = [...listEl.querySelectorAll('[data-menu-id]')].map((el) => Number(el.dataset.menuId));
          nav = { ...nav, menu: ids.map((id) => nav.menu.find((m) => m.id === id)) };
          await api.replaceAll('navigation', nav);
          showToast('মেনু ক্রম সংরক্ষিত হয়েছে');
          render();
        },
      });
    }

    bodyEl.querySelector('#tb-promo-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      nav = {
        ...nav,
        promo_bar: {
          enabled: f.querySelector('[name="enabled"]').checked,
          text: f.querySelector('[name="text"]').value,
          link: f.querySelector('[name="link"]').value,
        },
      };
      await api.replaceAll('navigation', nav);
      showToast('প্রচার-লেখা সংরক্ষিত হয়েছে');
    });

    bodyEl.querySelector('#tb-footer-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      nav = {
        ...nav,
        footer: {
          ...nav.footer,
          description: f.querySelector('[name="description"]').value,
          copyright: f.querySelector('[name="copyright"]').value,
          newsletter_title: f.querySelector('[name="newsletter_title"]').value,
          newsletter_enabled: f.querySelector('[name="newsletter_enabled"]').checked,
        },
      };
      await api.replaceAll('navigation', nav);
      showToast('ফুটার তথ্য সংরক্ষিত হয়েছে');
      render();
    });

    bindFormWidgets(bodyEl);
  }

  bodyEl.addEventListener('click', async (e) => {
    if (e.target.closest('#tb-nav-add-item')) {
      openOverlay({
        title: 'নতুন মেনু আইটেম যোগ',
        size: 'sm',
        bodyHtml: `<div class="tb-stack">
          ${renderInput({ label: 'মেনু নাম', name: 'm_lbl', required: true })}
          ${renderInput({ label: 'লিংক URL', name: 'm_url', value: 'shop.html' })}
          ${renderToggle({ label: 'নতুন ট্যাবে খুলুন', name: 'm_tab', checked: false })}
        </div>`,
        footerHtml: renderButton({ label: 'যোগ করুন', variant: 'primary', id: 'tb-m-save' }),
        onMount: (ov, close) => {
          ov.querySelector('#tb-m-save')?.addEventListener('click', async () => {
            const label = ov.querySelector('[name="m_lbl"]').value.trim();
            if (!label) return;
            nav = {
              ...nav,
              menu: [...nav.menu, { id: Date.now(), label, url: ov.querySelector('[name="m_url"]').value, new_tab: ov.querySelector('[name="m_tab"]').checked, visible: true, children: [] }],
            };
            await api.replaceAll('navigation', nav);
            close();
            showToast('মেনু আইটেম যোগ হয়েছে');
            render();
          });
        },
      });
      return;
    }
    const del = e.target.closest('[data-nav-del]');
    if (del) {
      const id = Number(del.dataset.navDel);
      nav = { ...nav, menu: nav.menu.filter((m) => m.id !== id) };
      await api.replaceAll('navigation', nav);
      showToast('মেনু আইটেম সরানো হয়েছে', { type: 'warn' });
      render();
    }
  });

  bodyEl.addEventListener('change', async (e) => {
    const tog = e.target.closest('[data-nav-tog]');
    if (tog) {
      const id = Number(tog.dataset.navTog);
      nav = { ...nav, menu: nav.menu.map((m) => (m.id === id ? { ...m, visible: tog.checked } : m)) };
      await api.replaceAll('navigation', nav);
      showToast('মেনু দৃশ্যমানতা আপডেট হয়েছে');
      render();
    }
  });

  render();
}

/* ব্র্যান্ড ব্যবস্থাপনা (অধ্যায় ১০.৩) — ৪টি ব্র্যান্ড, kind, groups, পণ্য বরাদ্দ ও লাইভ প্রিভিউ */

import { api } from '../core/api.js';
import { store } from '../core/store.js';
import { ic } from '../core/icons.js';
import { esc, bn, slugify } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderStatusBadge, renderBadge } from '../components/card.js';
import { renderPageHeader, renderTabs, bindTabs } from '../components/misc.js';
import { renderInput, renderSlugInput, renderTextarea, renderSelect, renderToggle, bindFormWidgets } from '../components/form.js';
import { renderImageUploader, bindUploaders } from '../components/uploader.js';
import { openConfirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export async function mountBrands(root) {
  let brands = await api.list('brands');
  let products = await api.list('products');
  let selectedId = brands[0]?.id || null;
  let activeTab = 'info';

  root.querySelector('#tb-brands-head').innerHTML = renderPageHeader({
    title: 'ব্র্যান্ড ব্যবস্থাপনা',
    subtitle: 'তাইয়্যিব বাজারের অধীনস্থ ব্র্যান্ডসমূহ, তথ্য ও পণ্যতালিকা',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'ব্র্যান্ড' }],
    actionsHtml: renderButton({ label: 'নতুন ব্র্যান্ড', variant: 'primary', icon: 'plus', id: 'tb-brand-new-btn' }),
  });

  const bodyEl = root.querySelector('#tb-brands-body');

  function render() {
    const selected = brands.find((b) => String(b.id) === String(selectedId)) || {
      id: null, name: '', name_en: '', slug: '', kind: 'shop', description: '',
      address: '', phone: '', whatsapp: '', logo: '', cover: '', groups: [], order: brands.length + 1, is_active: true,
    };

    const listHtml = brands
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .map((b) => `
        <div class="tb-sort-item" data-sort-item data-brand-id="${esc(b.id)}"
             style="${String(b.id) === String(selected.id) ? 'border-color:var(--gold);background:var(--warn-bg);' : ''}">
          <div class="tb-row" style="gap:10px;min-width:0;flex:1;cursor:pointer;" data-select-brand="${esc(b.id)}">
            <img src="../${esc(b.logo || 'assets/img/logo-icon.png')}" alt="" class="tb-dt-cell-thumb" style="object-fit:contain;padding:3px;">
            <div style="min-width:0;">
              <div style="font-weight:700;font-size:14px;">${esc(b.name)}</div>
              <div class="tb-muted" style="font-size:12px;">${esc(b.kind)} · ক্রম ${bn(b.order || 1)}</div>
            </div>
          </div>
          <div class="tb-row" style="gap:4px;">
            ${renderStatusBadge(b.is_active ? 'active' : 'inactive')}
            <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-del-brand="${esc(b.id)}" aria-label="মুছুন">${ic('trash-2', 'tb-ic--sm')}</button>
          </div>
        </div>`).join('');

    const assigned = products.filter((p) => p.brand_id === selected.id);
    const unassigned = products.filter((p) => p.brand_id !== selected.id);

    const groupsHtml = (selected.groups || []).map((g, idx) => `
      <div class="tb-card tb-card--compact" data-brand-group="${idx}">
        <div class="tb-form-row" style="align-items:center;">
          <input type="text" class="tb-input" data-grp-title value="${esc(g.t)}" placeholder="গ্রুপের নাম (যেমন: স্টেশনারি)">
          <div class="tb-row" style="flex-wrap:nowrap;">
            <input type="text" class="tb-input" data-grp-items value="${esc((g.i || []).join(', '))}" placeholder="পণ্যসমূহ (কমা দিয়ে)">
            <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-rm-grp>${ic('trash-2', 'tb-ic--sm')}</button>
          </div>
        </div>
      </div>`).join('');

    bodyEl.innerHTML = `
      <div class="tb-grid">
        <div class="tb-col-4">
          <div class="tb-card tb-stack">
            <h2 class="tb-card-title" style="font-size:16px;">ব্র্যান্ড তালিকা</h2>
            <div class="tb-stack" style="gap:8px;">${listHtml}</div>
            <div class="tb-card tb-card--compact" style="background:var(--info-bg);border-color:var(--info);">
              <div style="font-size:12.5px;">
                <strong>সংযোগ নোট:</strong> ওয়েবসাইটে ব্র্যান্ডে ক্লিক করলে <code class="tb-mono">brand.html?b=${esc(selected.slug || 'slug')}</code> পেজে ওই ব্র্যান্ডের সব পণ্য ও তথ্য দেখায়।
              </div>
            </div>
          </div>
        </div>

        <div class="tb-col-8">
          <div class="tb-card tb-stack">
            <div id="tb-brand-tabs"></div>

            ${activeTab === 'info' ? `
              <form id="tb-brand-form" class="tb-stack">
                <!-- @csrf -->
                <div class="tb-form-row">
                  ${renderInput({ label: 'ব্র্যান্ডের নাম', name: 'name', value: selected.name, required: true })}
                  ${renderSlugInput({ label: 'স্লাগ', name: 'slug', value: selected.slug, sourceSelector: '[name="name"]' })}
                </div>
                <div class="tb-form-row tb-form-row--3">
                  ${renderSelect({
                    label: 'ধরন (kind)',
                    name: 'kind',
                    value: selected.kind,
                    options: [
                      { value: 'shop', label: 'shop (সরাসরি শপ)' },
                      { value: 'items', label: 'items (পণ্যতালিকা ও কার্ড)' },
                      { value: 'services', label: 'services (সার্ভিস)' },
                    ],
                  })}
                  ${renderInput({ label: 'ক্রম (Order)', name: 'order', type: 'number', value: selected.order || 1 })}
                  ${renderInput({ label: 'ফোন', name: 'phone', value: selected.phone || '' })}
                </div>
                <div class="tb-form-row">
                  ${renderInput({ label: 'WhatsApp নম্বর', name: 'whatsapp', value: selected.whatsapp || '', placeholder: '8801XXXXXXXXX' })}
                  ${renderInput({ label: 'ঠিকানা', name: 'address', value: selected.address || '' })}
                </div>
                ${renderTextarea({ label: 'বিবরণ', name: 'description', value: selected.description || '' })}
                <div class="tb-form-row">
                  ${renderImageUploader({ label: 'লোগো (PNG)', name: 'logo', value: selected.logo || '' })}
                  ${renderImageUploader({ label: 'কভার ছবি', name: 'cover', value: selected.cover || '' })}
                </div>
                <div>
                  <div class="tb-between" style="margin-bottom:8px;">
                    <strong>গ্রুপভিত্তিক পণ্যতালিকা (groups)</strong>
                    <button type="button" class="tb-btn tb-btn--outline tb-btn--sm" id="tb-add-grp-btn">${ic('plus', 'tb-ic--sm')} গ্রুপ যোগ</button>
                  </div>
                  <div class="tb-stack" id="tb-brand-groups" style="gap:8px;">${groupsHtml}</div>
                </div>
                <div class="tb-between">
                  ${renderToggle({ label: 'ব্র্যান্ড সক্রিয় রাখুন', name: 'is_active', checked: selected.is_active })}
                  ${renderButton({ label: 'সংরক্ষণ করুন', variant: 'primary', icon: 'save', type: 'submit' })}
                </div>
              </form>
            ` : activeTab === 'assign' ? `
              <div class="tb-grid-2">
                <div class="tb-card tb-card--compact">
                  <h4 style="margin-bottom:8px;">অন্য ব্র্যান্ডের পণ্য (${bn(unassigned.length)})</h4>
                  <div class="tb-stack" style="gap:4px;max-height:260px;overflow-y:auto;">
                    ${unassigned.map((p) => `<button type="button" class="tb-pop-item" data-brand-assign="${p.id}" style="justify-content:space-between;">
                      <span>${esc(p.name)}</span>${ic('arrow-right', 'tb-ic--sm')}
                    </button>`).join('')}
                  </div>
                </div>
                <div class="tb-card tb-card--compact">
                  <h4 style="margin-bottom:8px;">${esc(selected.name)} এর পণ্য (${bn(assigned.length)})</h4>
                  <div class="tb-stack" style="gap:4px;max-height:260px;overflow-y:auto;">
                    ${assigned.map((p) => `<div class="tb-pop-item" style="justify-content:space-between;">
                      <span>${esc(p.name)}</span>${renderBadge('বরাদ্দকৃত', 'ok')}
                    </div>`).join('') || '<span class="tb-muted">কোনো পণ্য নেই</span>'}
                  </div>
                </div>
              </div>
            ` : `
              <div class="tb-preview-box tb-stack">
                <div class="tb-between">
                  <div class="tb-row">
                    <img src="../${esc(selected.logo || 'assets/img/logo-icon.png')}" alt="" style="height:48px;object-fit:contain;">
                    <div>
                      <h3 style="margin:0;">${esc(selected.name)}</h3>
                      <span class="tb-muted" style="font-size:12px;">${esc(selected.category_label || selected.kind)}</span>
                    </div>
                  </div>
                  <a href="../brand.html?b=${esc(selected.slug)}" target="_blank" rel="noopener" class="tb-btn tb-btn--dark tb-btn--sm">লাইভ পেজ দেখুন ${ic('external-link', 'tb-ic--sm')}</a>
                </div>
                <p style="font-size:13.5px;">${esc(selected.description)}</p>
                <div class="tb-row">
                  ${(selected.groups || []).map((g) => renderBadge(`${g.t} (${bn((g.i || []).length)})`, 'info')).join('')}
                </div>
              </div>
            `}
          </div>
        </div>
      </div>`;

    const tabsEl = bodyEl.querySelector('#tb-brand-tabs');
    tabsEl.innerHTML = renderTabs({
      activeId: activeTab,
      tabs: [
        { id: 'info', label: 'ব্র্যান্ড তথ্য' },
        ...(selected.id ? [
          { id: 'assign', label: 'পণ্য বরাদ্দ', count: assigned.length },
          { id: 'preview', label: 'লাইভ প্রিভিউ' },
        ] : []),
      ],
    });
    bindTabs(tabsEl, (id) => {
      activeTab = id;
      render();
    });

    const formEl = bodyEl.querySelector('#tb-brand-form');
    if (formEl) {
      bindFormWidgets(formEl);
      bindUploaders(formEl);
      formEl.querySelector('#tb-add-grp-btn')?.addEventListener('click', () => {
        const div = document.createElement('div');
        div.className = 'tb-card tb-card--compact';
        div.dataset.brandGroup = 'new';
        div.innerHTML = `<div class="tb-form-row" style="align-items:center;">
          <input type="text" class="tb-input" data-grp-title placeholder="গ্রুপের নাম">
          <div class="tb-row" style="flex-wrap:nowrap;">
            <input type="text" class="tb-input" data-grp-items placeholder="পণ্যসমূহ (কমা দিয়ে)">
            <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-rm-grp>${ic('trash-2', 'tb-ic--sm')}</button>
          </div>
        </div>`;
        formEl.querySelector('#tb-brand-groups').appendChild(div);
      });
      formEl.addEventListener('click', (e) => {
        if (e.target.closest('[data-rm-grp]')) e.target.closest('[data-brand-group]')?.remove();
      });
      formEl.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = formEl.querySelector('[name="name"]').value.trim();
        if (!name) return showToast('ব্র্যান্ডের নাম লিখুন', { type: 'err' });
        const groups = [...formEl.querySelectorAll('[data-brand-group]')].map((el) => ({
          t: el.querySelector('[data-grp-title]').value.trim(),
          i: el.querySelector('[data-grp-items]').value.split(',').map((s) => s.trim()).filter(Boolean),
        })).filter((g) => g.t);
        const slug = formEl.querySelector('[name="slug"]').value.trim() || slugify(name);
        const payload = {
          name, slug,
          kind: formEl.querySelector('[name="kind"]').value,
          order: Number(formEl.querySelector('[name="order"]').value || 1),
          phone: formEl.querySelector('[name="phone"]').value,
          whatsapp: formEl.querySelector('[name="whatsapp"]').value,
          address: formEl.querySelector('[name="address"]').value,
          description: formEl.querySelector('[name="description"]').value,
          logo: formEl.querySelector('[name="logo"]').value,
          cover: formEl.querySelector('[name="cover"]').value,
          groups,
          is_active: formEl.querySelector('[name="is_active"]').checked,
        };
        if (selected.id) {
          await api.update('brands', selected.id, payload);
          showToast('ব্র্যান্ড হালনাগাদ হয়েছে');
        } else {
          const created = await api.create('brands', { id: slug, ...payload });
          selectedId = created.id;
          showToast('নতুন ব্র্যান্ড যোগ করা হয়েছে');
        }
        brands = await api.list('brands');
        render();
      });
    }
  }

  bodyEl.addEventListener('click', async (e) => {
    const sel = e.target.closest('[data-select-brand]');
    if (sel) {
      selectedId = sel.dataset.selectBrand;
      activeTab = 'info';
      render();
      return;
    }
    const del = e.target.closest('[data-del-brand]');
    if (del) {
      const id = del.dataset.delBrand;
      openConfirmDialog({
        title: 'ব্র্যান্ড মুছবেন?',
        message: 'এই ব্র্যান্ডটি মুছে ফেললে আর ফেরানো যাবে না।',
        onConfirm: async () => {
          await api.remove('brands', id);
          brands = await api.list('brands');
          selectedId = brands[0]?.id || null;
          showToast('ব্র্যান্ড মুছে ফেলা হয়েছে', { type: 'err' });
          render();
        },
      });
      return;
    }
    const assign = e.target.closest('[data-brand-assign]');
    if (assign && selectedId) {
      await api.update('products', Number(assign.dataset.brandAssign), { brand_id: selectedId });
      products = await api.list('products');
      showToast('পণ্যটি ব্র্যান্ডে বরাদ্দ হয়েছে');
      render();
    }
  });

  root.querySelector('#tb-brand-new-btn')?.addEventListener('click', () => {
    selectedId = null;
    activeTab = 'info';
    render();
  });

  render();
}

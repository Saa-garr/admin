/* ক্যাটাগরি ব্যবস্থাপনা (অধ্যায় ১০.২) — ট্রি তালিকা, ডান ফর্ম ও পণ্য বরাদ্দ ট্রান্সফার */

import { api } from '../core/api.js';
import { store } from '../core/store.js';
import { ic } from '../core/icons.js';
import { esc, bn, slugify } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderStatusBadge } from '../components/card.js';
import { renderPageHeader, renderTabs, bindTabs } from '../components/misc.js';
import { renderInput, renderSlugInput, renderTextarea, renderSelect, renderToggle, bindFormWidgets } from '../components/form.js';
import { renderImageUploader, bindUploaders } from '../components/uploader.js';
import { openConfirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export async function mountCategories(root) {
  let categories = await api.list('categories');
  let products = await api.list('products');
  let selectedId = categories[0]?.id || null;
  let activeTab = 'details';

  root.querySelector('#tb-cats-head').innerHTML = renderPageHeader({
    title: 'ক্যাটাগরি ব্যবস্থাপনা',
    subtitle: 'ক্যাটাগরি, সাব-ক্যাটাগরি, ক্রম ও পণ্য বরাদ্দ পরিচালনা',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'ক্যাটাগরি' }],
    actionsHtml: renderButton({ label: 'নতুন ক্যাটাগরি', variant: 'primary', icon: 'plus', id: 'tb-cat-new-btn' }),
  });

  const bodyEl = root.querySelector('#tb-cats-body');

  function render() {
    const selected = categories.find((c) => c.id === selectedId) || {
      id: null, name: '', slug: '', description: '', parent_id: '', order: categories.length + 1,
      image_240: '', show_on_home: true, is_active: true,
    };

    const countProducts = (cid) => products.filter((p) => (p.category_ids || []).includes(cid)).length;

    const treeItems = categories
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .map((c) => {
        const isSub = Boolean(c.parent_id);
        const isSel = c.id === selected.id;
        return `
          <div class="tb-sort-item" data-sort-item data-cat-id="${c.id}"
               style="${isSub ? 'margin-inline-start:24px;' : ''}${isSel ? 'border-color:var(--gold);background:var(--warn-bg);' : ''}">
            <div class="tb-row" style="gap:8px;min-width:0;flex:1;cursor:pointer;" data-select-cat="${c.id}">
              <span class="tb-drag-handle">${ic('grip-vertical', 'tb-ic--sm')}</span>
              <div style="min-width:0;">
                <div style="font-weight:600;font-size:14px;">${esc(c.name)}</div>
                <div class="tb-muted" style="font-size:12px;">${bn(countProducts(c.id))}টি পণ্য</div>
              </div>
            </div>
            <div class="tb-row" style="gap:4px;">
              ${renderStatusBadge(c.is_active ? 'active' : 'inactive')}
              <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-del-cat="${c.id}" aria-label="মুছুন">${ic('trash-2', 'tb-ic--sm')}</button>
            </div>
          </div>`;
      }).join('');

    const assignedProds = products.filter((p) => (p.category_ids || []).includes(selected.id));
    const unassignedProds = products.filter((p) => !(p.category_ids || []).includes(selected.id));

    bodyEl.innerHTML = `
      <div class="tb-grid">
        <div class="tb-col-4">
          <div class="tb-card tb-stack">
            <div class="tb-between">
              <h2 class="tb-card-title" style="font-size:16px;">ক্যাটাগরি ট্রি</h2>
              <span class="tb-muted" style="font-size:12px;">টেনে ক্রম বদলান</span>
            </div>
            <div class="tb-sortable" id="tb-cat-tree">${treeItems}</div>
          </div>
        </div>

        <div class="tb-col-8">
          <div class="tb-card tb-stack">
            <div id="tb-cat-tabs"></div>
            ${activeTab === 'details' ? `
              <form id="tb-cat-form" class="tb-stack">
                <!-- @csrf -->
                ${renderFormRowHtml(selected, categories)}
                <div class="tb-row" style="justify-content:flex-end;">
                  ${renderButton({ label: selected.id ? 'হালনাগাদ করুন' : 'তৈরি করুন', variant: 'primary', icon: 'save', type: 'submit' })}
                </div>
              </form>
            ` : `
              <div class="tb-stack">
                <p class="tb-muted" style="font-size:13px;">বাম ও ডানের মধ্যে ক্লিক করে "${esc(selected.name)}" ক্যাটাগরিতে পণ্য বরাদ্দ বা অপসারণ করুন।</p>
                <input type="search" id="tb-cat-prod-search" class="tb-input" placeholder="পণ্য খুঁজুন…">
                <div class="tb-grid-2">
                  <div class="tb-card tb-card--compact">
                    <h4 style="margin-bottom:8px;">অন্যান্য পণ্য (${bn(unassignedProds.length)})</h4>
                    <div class="tb-stack" style="gap:6px;max-height:280px;overflow-y:auto;" id="tb-cat-unassigned">
                      ${unassignedProds.map((p) => `<button type="button" class="tb-pop-item" data-assign-prod="${p.id}" style="justify-content:space-between;">
                        <span>${esc(p.name)}</span>${ic('arrow-right', 'tb-ic--sm')}
                      </button>`).join('') || '<span class="tb-muted">সব পণ্য বরাদ্দ হয়েছে</span>'}
                    </div>
                  </div>
                  <div class="tb-card tb-card--compact">
                    <h4 style="margin-bottom:8px;">এই ক্যাটাগরির পণ্য (${bn(assignedProds.length)})</h4>
                    <div class="tb-stack" style="gap:6px;max-height:280px;overflow-y:auto;" id="tb-cat-assigned">
                      ${assignedProds.map((p) => `<button type="button" class="tb-pop-item" data-unassign-prod="${p.id}" style="justify-content:space-between;">
                        ${ic('arrow-left', 'tb-ic--sm')}<span>${esc(p.name)}</span>
                      </button>`).join('') || '<span class="tb-muted">কোনো পণ্য বরাদ্দ নেই</span>'}
                    </div>
                  </div>
                </div>
              </div>
            `}
          </div>
        </div>
      </div>`;

    const tabsEl = bodyEl.querySelector('#tb-cat-tabs');
    tabsEl.innerHTML = renderTabs({
      activeId: activeTab,
      tabs: [
        { id: 'details', label: 'সাধারণ তথ্য' },
        ...(selected.id ? [{ id: 'assign', label: 'পণ্য বরাদ্দ', count: assignedProds.length }] : []),
      ],
    });
    bindTabs(tabsEl, (id) => {
      activeTab = id;
      render();
    });

    if (window.Sortable) {
      window.Sortable.create(bodyEl.querySelector('#tb-cat-tree'), {
        onEnd: async () => {
          const orderedIds = [...bodyEl.querySelectorAll('#tb-cat-tree [data-cat-id]')].map((el) => Number(el.dataset.catId));
          await Promise.all(orderedIds.map((id, idx) => api.update('categories', id, { order: idx + 1 })));
          categories = await api.list('categories');
          showToast('ক্যাটাগরি ক্রম সংরক্ষিত হয়েছে');
        },
      });
    }

    const formEl = bodyEl.querySelector('#tb-cat-form');
    if (formEl) {
      bindFormWidgets(formEl);
      bindUploaders(formEl);
      formEl.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = formEl.querySelector('[name="name"]').value.trim();
        if (!name) return showToast('ক্যাটাগরির নাম লিখুন', { type: 'err' });
        const payload = {
          name,
          slug: formEl.querySelector('[name="slug"]').value.trim() || slugify(name),
          description: formEl.querySelector('[name="description"]').value,
          parent_id: formEl.querySelector('[name="parent_id"]').value ? Number(formEl.querySelector('[name="parent_id"]').value) : null,
          order: Number(formEl.querySelector('[name="order"]').value || 1),
          image_240: formEl.querySelector('[name="image_240"]').value,
          show_on_home: formEl.querySelector('[name="show_on_home"]').checked,
          is_active: formEl.querySelector('[name="is_active"]').checked,
        };
        if (selected.id) {
          await api.update('categories', selected.id, payload);
          showToast('ক্যাটাগরি হালনাগাদ হয়েছে');
        } else {
          const created = await api.create('categories', payload);
          selectedId = created.id;
          showToast('নতুন ক্যাটাগরি যোগ করা হয়েছে');
        }
        categories = await api.list('categories');
        store.emit('data_changed', 'categories');
        render();
      });
    }
  }

  function renderFormRowHtml(selected, allCats) {
    const parents = [{ value: '', label: 'মূল ক্যাটাগরি (নেই)' }, ...allCats.filter((c) => c.id !== selected.id && !c.parent_id).map((c) => ({ value: c.id, label: c.name }))];
    return [
      `<div class="tb-form-row">
        ${renderInput({ label: 'ক্যাটাগরির নাম', name: 'name', value: selected.name, required: true })}
        ${renderSlugInput({ label: 'স্লাগ', name: 'slug', value: selected.slug, sourceSelector: '[name="name"]' })}
      </div>`,
      `<div class="tb-form-row">
        ${renderSelect({ label: 'প্যারেন্ট ক্যাটাগরি', name: 'parent_id', value: selected.parent_id || '', options: parents })}
        ${renderInput({ label: 'ক্রম (Order)', name: 'order', type: 'number', value: selected.order || 1 })}
      </div>`,
      renderTextarea({ label: 'বিবরণ', name: 'description', value: selected.description || '' }),
      renderImageUploader({ label: 'ক্যাটাগরি ছবি', name: 'image_240', value: selected.image_240 || '', hint: '২৪০×২৪০ ও ৪৮০×৪৮০ WebP (বিদ্যমান cats/ ছবির মতো)' }),
      `<div class="tb-row">
        ${renderToggle({ label: 'হোমপেজে দেখান', name: 'show_on_home', checked: selected.show_on_home })}
        ${renderToggle({ label: 'সক্রিয়', name: 'is_active', checked: selected.is_active })}
      </div>`,
    ].join('');
  }

  bodyEl.addEventListener('click', async (e) => {
    const sel = e.target.closest('[data-select-cat]');
    if (sel) {
      selectedId = Number(sel.dataset.selectCat);
      activeTab = 'details';
      render();
      return;
    }
    const del = e.target.closest('[data-del-cat]');
    if (del) {
      const id = Number(del.dataset.delCat);
      const cat = categories.find((c) => c.id === id);
      openConfirmDialog({
        title: 'ক্যাটাগরি মুছবেন?',
        message: `"${cat?.name}" মুছে ফেললে আর ফেরানো যাবে না।`,
        onConfirm: async () => {
          await api.remove('categories', id);
          categories = await api.list('categories');
          selectedId = categories[0]?.id || null;
          showToast('ক্যাটাগরি মুছে ফেলা হয়েছে', { type: 'err' });
          render();
        },
      });
      return;
    }
    const assign = e.target.closest('[data-assign-prod]');
    if (assign && selectedId) {
      const pid = Number(assign.dataset.assignProd);
      const p = products.find((x) => x.id === pid);
      const nextCats = [...new Set([...(p.category_ids || []), selectedId])];
      await api.update('products', pid, { category_ids: nextCats });
      products = await api.list('products');
      render();
      return;
    }
    const unassign = e.target.closest('[data-unassign-prod]');
    if (unassign && selectedId) {
      const pid = Number(unassign.dataset.unassignProd);
      const p = products.find((x) => x.id === pid);
      const nextCats = (p.category_ids || []).filter((c) => c !== selectedId);
      await api.update('products', pid, { category_ids: nextCats });
      products = await api.list('products');
      render();
    }
  });

  bodyEl.addEventListener('input', (e) => {
    if (e.target.id === 'tb-cat-prod-search') {
      const q = e.target.value.trim().toLowerCase();
      bodyEl.querySelectorAll('#tb-cat-unassigned button, #tb-cat-assigned button').forEach((btn) => {
        btn.style.display = btn.textContent.toLowerCase().includes(q) ? '' : 'none';
      });
    }
  });

  root.querySelector('#tb-cat-new-btn')?.addEventListener('click', () => {
    selectedId = null;
    activeTab = 'details';
    render();
  });

  render();
}

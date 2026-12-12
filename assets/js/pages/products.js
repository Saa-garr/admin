/* পণ্য ব্যবস্থাপনা ও পণ্য ফর্ম কন্ট্রোলার (অধ্যায় ১০.১) */

import { api } from '../core/api.js';
import { store, setUnsavedChanges } from '../core/store.js';
import { navigate } from '../core/router.js';
import { ic } from '../core/icons.js';
import { esc, bn, tk, slugify, formatDate } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderStatusBadge, renderBadge } from '../components/card.js';
import { mountDataTable } from '../components/data-table.js';
import { openConfirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { renderPageHeader, renderSortableList } from '../components/misc.js';
import {
  renderFormSection, renderFormRow, renderInput, renderNumberInput, renderSelect,
  renderToggle, renderTagInput, renderSlugInput, renderRichText, renderTextarea, bindFormWidgets,
} from '../components/form.js';
import { renderGalleryUploader, renderImageUploader, bindUploaders } from '../components/uploader.js';

export async function mountProductsList(root) {
  root.querySelector('#tb-products-head').innerHTML = renderPageHeader({
    title: 'পণ্য ব্যবস্থাপনা',
    subtitle: 'খুচরা, ব্র্যান্ড-পণ্য ও পাইকারি পণ্যের তালিকা',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'পণ্য' }],
    actionsHtml: renderButton({ label: 'নতুন পণ্য যোগ করুন', variant: 'primary', icon: 'plus', id: 'tb-add-product-btn' }),
  });
  root.querySelector('#tb-add-product-btn')?.addEventListener('click', () => navigate('/products/new'));

  const [products, categories, brands] = await Promise.all([
    api.list('products'),
    api.list('categories'),
    api.list('brands'),
  ]);

  const catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));
  const brandMap = Object.fromEntries(brands.map((b) => [b.id, b.name]));

  const bodyEl = root.querySelector('#tb-products-body');
  const table = mountDataTable(bodyEl, {
    searchPlaceholder: 'নাম বা SKU দিয়ে খুঁজুন…',
    searchKeys: ['name', 'sku', 'tags'],
    columns: [
      {
        key: 'name',
        label: 'পণ্য ও SKU',
        sortable: true,
        render: (r) => {
          const imgUrl = r.images?.[0]?.url ? `../${r.images[0].url}` : '../assets/img/logo-icon.png';
          return `<div style="display:flex;align-items:center;gap:10px;min-width:190px;">
            <img src="${esc(imgUrl)}" alt="" class="tb-dt-cell-thumb" loading="lazy">
            <div>
              <a href="#/products/${esc(r.id)}/edit" style="font-weight:600;color:var(--tx);">${esc(r.name)}</a>
              <div class="tb-muted tb-mono" style="font-size:11.5px;">${esc(r.sku || '—')}</div>
            </div>
          </div>`;
        },
      },
      {
        key: 'category_ids',
        label: 'ক্যাটাগরি',
        render: (r) => (r.category_ids || []).map((cid) => catMap[cid] || cid).join(', ') || '—',
      },
      {
        key: 'brand_id',
        label: 'ব্র্যান্ড',
        sortable: true,
        render: (r) => brandMap[r.brand_id] || 'তাইয়্যিব এগ্রো',
      },
      {
        key: 'price',
        label: 'দাম',
        sortable: true,
        render: (r) =>
          `<div class="tb-num"><strong>${tk(r.price)}</strong>${
            r.sale_price ? ` <s class="tb-muted" style="font-size:12px;">${tk(r.sale_price)}</s>` : ''
          }</div>`,
      },
      {
        key: 'stock',
        label: 'স্টক',
        sortable: true,
        render: (r) => {
          const st = Number(r.stock || 0);
          const tone = st <= 0 ? 'out_of_stock' : st <= (r.low_stock_at || 10) ? 'low_stock' : 'in_stock';
          return renderStatusBadge(tone, `${bn(st)} ${r.unit || 'টি'}`);
        },
      },
      {
        key: 'type',
        label: 'ধরন',
        render: (r) =>
          `<div class="tb-row" style="gap:4px;">
            ${renderBadge(r.type === 'wholesale' ? 'পাইকারি' : 'খুচরা', r.type === 'wholesale' ? 'warn' : 'neutral')}
            ${r.is_featured ? `<span title="ফিচার্ড" style="color:var(--gold);">${ic('star', 'tb-ic--sm')}</span>` : ''}
            ${r.is_best_seller ? `<span title="বেস্ট সেলার" style="color:var(--err);">${ic('flame', 'tb-ic--sm')}</span>` : ''}
          </div>`,
      },
      {
        key: 'is_active',
        label: 'সক্রিয়',
        render: (r) =>
          `<label class="tb-toggle" style="min-height:32px;">
            <input type="checkbox" data-toggle-id="${esc(r.id)}" ${r.is_active ? 'checked' : ''} aria-label="সক্রিয় টগল">
            <span class="tb-toggle-track"></span>
          </label>`,
      },
    ],
    rows: products,
    filters: [
      { key: 'brand_id', label: 'ব্র্যান্ড', options: brands.map((b) => ({ value: b.id, label: b.name })) },
      {
        key: 'type',
        label: 'ধরন',
        options: [{ value: 'retail', label: 'খুচরা' }, { value: 'wholesale', label: 'পাইকারি' }],
      },
      {
        key: 'stock_state',
        label: 'স্টক',
        options: [{ value: 'in', label: 'আছে' }, { value: 'low', label: 'কম' }, { value: 'out', label: 'শেষ' }],
        match: (r, v) => {
          const st = Number(r.stock || 0);
          if (v === 'out') return st <= 0;
          if (v === 'low') return st > 0 && st <= Number(r.low_stock_at || 10);
          return st > Number(r.low_stock_at || 10);
        },
      },
      {
        key: 'flag',
        label: 'ফ্ল্যাগ',
        options: [{ value: 'featured', label: 'ফিচার্ড' }, { value: 'best', label: 'বেস্ট সেলার' }],
        match: (r, v) => (v === 'featured' ? Boolean(r.is_featured) : Boolean(r.is_best_seller)),
      },
      {
        key: 'price_range',
        label: 'দাম',
        options: [
          { value: 'u500', label: '≤ ৳৫০০' },
          { value: '500_2000', label: '৳৫০০ – ৳২,০০০' },
          { value: 'a2000', label: '৳২,০০০+' },
        ],
        match: (r, v) => {
          const p = Number(r.price || 0);
          if (v === 'u500') return p <= 500;
          if (v === '500_2000') return p > 500 && p <= 2000;
          return p > 2000;
        },
      },
    ],
    onToggle: async (id, checked) => {
      await api.update('products', Number(id), { is_active: checked });
      showToast(checked ? 'পণ্যটি সক্রিয় করা হয়েছে' : 'পণ্যটি নিষ্ক্রিয় করা হয়েছে');
      store.emit('data_changed', 'products');
    },
    onRowAction: (action, id, row) => {
      if (action === 'edit') {
        navigate(`/products/${id}/edit`);
      } else if (action === 'delete') {
        openConfirmDialog({
          title: 'পণ্য মুছে ফেলবেন?',
          message: `"${row?.name}" মুছে ফেললে আর ফেরানো যাবে না।`,
          typeToConfirm: row?.sku || 'DELETE',
          onConfirm: async () => {
            await api.remove('products', Number(id));
            table.setRows(await api.list('products'));
            showToast('পণ্যটি মুছে ফেলা হয়েছে', { type: 'err' });
            store.emit('data_changed', 'products');
          },
        });
      }
    },
    onBulkAction: async (action, ids) => {
      if (action === 'activate' || action === 'deactivate') {
        await Promise.all(ids.map((id) => api.update('products', Number(id), { is_active: action === 'activate' })));
        table.setRows(await api.list('products'));
        showToast(`${bn(ids.length)}টি পণ্যের অবস্থা হালনাগাদ হয়েছে`);
      } else if (action === 'delete') {
        openConfirmDialog({
          title: 'নির্বাচিত পণ্য মুছবেন?',
          message: `মোট ${bn(ids.length)}টি পণ্য মুছে ফেলা হবে।`,
          onConfirm: async () => {
            await Promise.all(ids.map((id) => api.remove('products', Number(id))));
            table.setRows(await api.list('products'));
            showToast('নির্বাচিত পণ্য মুছে ফেলা হয়েছে', { type: 'err' });
          },
        });
      }
    },
  });
}

export async function mountProductForm(root, { params = {} } = {}) {
  const isEdit = Boolean(params.id);
  const [products, categories, brands] = await Promise.all([
    api.list('products'),
    api.list('categories'),
    api.list('brands'),
  ]);

  const existing = isEdit ? products.find((p) => String(p.id) === String(params.id)) : null;
  const prod = existing || {
    name: '', slug: '', description: '', sku: '', type: 'retail', moq: 1, unit: 'টি',
    price: 0, sale_price: '', stock: 0, low_stock_at: 10, availability: 'in_stock',
    images: [], highlights: [], specs: [], variants: [],
    category_ids: [], brand_id: 'agro', tags: [], related_ids: [],
    is_featured: false, is_best_seller: false, is_new: false, is_active: true,
    seo: { title: '', description: '', og_image: '' },
    history: [],
  };

  root.querySelector('#tb-pform-head').innerHTML = renderPageHeader({
    title: isEdit ? `সম্পাদনা: ${prod.name}` : 'নতুন পণ্য যোগ করুন',
    subtitle: 'পণ্যের বিস্তারিত তথ্য, ছবি, ভ্যারিয়েন্ট ও SEO কনফিগার করুন',
    breadcrumbs: [
      { label: 'ড্যাশবোর্ড', href: '#/dashboard' },
      { label: 'পণ্য', href: '#/products' },
      { label: isEdit ? 'সম্পাদনা' : 'নতুন পণ্য' },
    ],
  });

  const mainEl = root.querySelector('#tb-pform-main');
  const sideEl = root.querySelector('#tb-pform-side');

  const specsRowsHtml = (prod.specs || []).map((sp, i) => `
    <div class="tb-form-row tb-spec-row" style="align-items:center;">
      <input type="text" class="tb-input" data-spec-k value="${esc(sp.k)}" placeholder="বৈশিষ্ট্য (যেমন: ওজন)">
      <div class="tb-row" style="flex-wrap:nowrap;">
        <input type="text" class="tb-input" data-spec-v value="${esc(sp.v)}" placeholder="মান (যেমন: ৫০০ গ্রাম)">
        <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-rm-spec="${i}" aria-label="সারি সরান">${ic('trash-2', 'tb-ic--sm')}</button>
      </div>
    </div>`).join('');

  const variantsRowsHtml = (prod.variants || []).map((v) => `
    <tr data-variant-row>
      <td>${esc(Object.entries(v.attrs || {}).map(([k, val]) => `${k}: ${val}`).join(' / '))}</td>
      <td><input type="text" class="tb-input tb-mono" data-v-sku value="${esc(v.sku || '')}" style="min-height:36px;"></td>
      <td><input type="number" class="tb-input" data-v-price value="${esc(v.price || 0)}" style="min-height:36px;"></td>
      <td><input type="number" class="tb-input" data-v-stock value="${esc(v.stock || 0)}" style="min-height:36px;"></td>
    </tr>`).join('');

  const catTreeHtml = categories.map((c) => {
    const indent = c.parent_id ? 'margin-inline-start:20px;' : 'font-weight:600;';
    const checked = (prod.category_ids || []).includes(c.id);
    return `<label class="tb-check" style="${indent}">
      <input type="checkbox" name="category_ids" value="${c.id}" ${checked ? 'checked' : ''}>
      <span>${esc(c.name)}</span>
    </label>`;
  }).join('');

  const relOptions = products
    .filter((p) => String(p.id) !== String(prod.id))
    .map((p) => `<label class="tb-check">
      <input type="checkbox" name="related_ids" value="${p.id}" ${(prod.related_ids || []).includes(p.id) ? 'checked' : ''}>
      <span>${esc(p.name)} (${tk(p.price)})</span>
    </label>`).join('');

  mainEl.innerHTML = [
    renderFormSection({
      title: '১. মূল তথ্য',
      bodyHtml: [
        renderFormRow([
          renderInput({ label: 'পণ্যের নাম', name: 'name', value: prod.name, required: true, placeholder: 'যেমন: খাঁটি গাওয়া ঘি ৫০০ গ্রাম' }),
          renderSlugInput({ label: 'URL স্লাগ', name: 'slug', value: prod.slug, sourceSelector: '[name="name"]' }),
        ]),
        renderFormRow([
          renderInput({ label: 'SKU কোড', name: 'sku', value: prod.sku, placeholder: 'TA-GHEE-500' }),
          renderSelect({
            label: 'পণ্যের ধরন',
            name: 'type',
            value: prod.type,
            options: [{ value: 'retail', label: 'খুচরা পণ্য' }, { value: 'wholesale', label: 'পাইকারি পণ্য' }],
          }),
          renderInput({ label: 'একক', name: 'unit', value: prod.unit || 'টি', placeholder: 'টি / কেজি / পশু' }),
        ], 3),
        `<div id="tb-moq-wrap" class="${prod.type === 'wholesale' ? '' : 'tb-hidden'}">
          ${renderNumberInput({ label: 'ন্যূনতম অর্ডার পরিমাণ (MOQ)', name: 'moq', value: prod.moq || 1, addon: 'একক' })}
        </div>`,
        renderRichText({ label: 'পণ্যের বিবরণ', name: 'description', value: prod.description }),
      ].join(''),
    }),

    renderFormSection({
      title: '২. মূল্য ও স্টক',
      bodyHtml: [
        renderFormRow([
          renderNumberInput({ label: 'বর্তমান / বিক্রয় দাম', name: 'price', value: prod.price, required: true, attrs: 'min="1"' }),
          renderNumberInput({ label: 'পূর্বের / নিয়মিত দাম (ঐচ্ছিক)', name: 'sale_price', value: prod.sale_price || '', help: 'দিলে ছাড় % স্বয়ংক্রিয়ভাবে দেখায়' }),
        ]),
        `<div id="tb-disc-preview" class="tb-muted" style="font-size:13px;"></div>`,
        renderFormRow([
          renderNumberInput({ label: 'স্টক সংখ্যা', name: 'stock', value: prod.stock, addon: 'পরিমাণ' }),
          renderNumberInput({ label: 'কম-স্টক সতর্কতা সীমা', name: 'low_stock_at', value: prod.low_stock_at || 10, addon: 'সীমা' }),
          renderSelect({
            label: 'প্রাপ্যতা',
            name: 'availability',
            value: prod.availability,
            options: [
              { value: 'in_stock', label: 'আছে (In Stock)' },
              { value: 'out_of_stock', label: 'স্টক শেষ' },
              { value: 'preorder', label: 'প্রি-অর্ডার' },
            ],
          }),
        ], 3),
      ].join(''),
    }),

    renderFormSection({
      title: '৩. পণ্যের ছবি',
      bodyHtml: renderGalleryUploader({ name: 'images', images: prod.images || [] }),
    }),

    renderFormSection({
      title: '৪. হাইলাইট ও স্পেসিফিকেশন',
      bodyHtml: `
        <div class="tb-stack">
          <div>
            <div class="tb-between" style="margin-bottom:8px;">
              <strong>হাইলাইট বুলেট</strong>
              <button type="button" class="tb-btn tb-btn--outline tb-btn--sm" id="tb-add-hl-btn">${ic('plus', 'tb-ic--sm')} যোগ করুন</button>
            </div>
            ${renderSortableList({
              id: 'tb-hl-list',
              items: (prod.highlights || []).map((h, i) => ({
                id: i,
                html: `<input type="text" class="tb-input" data-hl-input value="${esc(h)}" style="min-height:36px;">`,
                rightHtml: `<button type="button" class="tb-btn-ic tb-btn-ic--danger" data-rm-hl aria-label="সরান">${ic('trash-2', 'tb-ic--sm')}</button>`,
              })),
            })}
          </div>
          <div>
            <div class="tb-between" style="margin-bottom:8px;">
              <strong>স্পেসিফিকেশন (কী–মান)</strong>
              <button type="button" class="tb-btn tb-btn--outline tb-btn--sm" id="tb-add-spec-btn">${ic('plus', 'tb-ic--sm')} সারি যোগ</button>
            </div>
            <div class="tb-stack" id="tb-specs-list" style="gap:8px;">${specsRowsHtml}</div>
          </div>
        </div>`,
    }),

    renderFormSection({
      title: '৫. ভ্যারিয়েন্ট (সাইজ, ওজন, রং)',
      description: 'ভবিষ্যৎ-প্রস্তুত: বৈশিষ্ট্য ও মান দিলে স্বয়ংক্রিয় কম্বিনেশন তৈরি হবে',
      bodyHtml: `
        <div class="tb-form-row">
          ${renderInput({ label: 'ভ্যারিয়েন্ট ধরন', name: 'var_attr', value: 'ওজন', placeholder: 'যেমন: ওজন বা সাইজ' })}
          ${renderInput({ label: 'মান (কমা দিয়ে)', name: 'var_vals', value: '', placeholder: 'যেমন: ৫০০ গ্রাম, ১ কেজি' })}
        </div>
        <div>${renderButton({ label: 'ভ্যারিয়েন্ট তৈরি করুন', variant: 'outline', size: 'sm', id: 'tb-gen-variants-btn' })}</div>
        <div class="tb-dt-scroll">
          <table class="tb-table">
            <thead><tr><th>কম্বিনেশন</th><th>SKU</th><th>দাম (৳)</th><th>স্টক</th></tr></thead>
            <tbody id="tb-variants-tbody">${variantsRowsHtml}</tbody>
          </table>
        </div>`,
    }),

    renderFormSection({
      title: '৬. সম্পর্ক (ক্যাটাগরি, ব্র্যান্ড ও ট্যাগ)',
      bodyHtml: `
        <div class="tb-form-row">
          <div>
            <span class="tb-label">ক্যাটাগরি (একাধিক নির্বাচন)</span>
            <div class="tb-stack" style="gap:4px;margin-top:8px;max-height:180px;overflow-y:auto;padding:8px;border:1px solid var(--bd);border-radius:var(--r-md);">
              ${catTreeHtml}
            </div>
          </div>
          <div class="tb-stack">
            ${renderSelect({ label: 'ব্র্যান্ড', name: 'brand_id', value: prod.brand_id || 'agro', options: brands.map((b) => ({ value: b.id, label: b.name })) })}
            ${renderTagInput({ label: 'ট্যাগ', name: 'tags', tags: prod.tags || [] })}
          </div>
        </div>
        <div>
          <span class="tb-label">সম্পর্কিত পণ্য</span>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px;margin-top:8px;max-height:150px;overflow-y:auto;padding:8px;border:1px solid var(--bd);border-radius:var(--r-md);">
            ${relOptions}
          </div>
        </div>`,
    }),

    renderFormSection({
      title: '৭. ডিসপ্লে ফ্ল্যাগ',
      bodyHtml: `<div class="tb-row">
        ${renderToggle({ label: 'ফিচার্ড পণ্য', name: 'is_featured', checked: prod.is_featured })}
        ${renderToggle({ label: 'বেস্ট সেলার', name: 'is_best_seller', checked: prod.is_best_seller })}
        ${renderToggle({ label: 'নতুন আগমন', name: 'is_new', checked: prod.is_new })}
      </div>`,
    }),

    renderFormSection({
      title: '৮. SEO ও সার্চ প্রিভিউ',
      bodyHtml: `
        ${renderInput({ label: 'মেটা টাইটেল (সর্বোচ্চ ৬০ অক্ষর)', name: 'seo_title', value: prod.seo?.title || '', help: 'অক্ষর গণনা: ' + bn((prod.seo?.title || '').length) + '/৬০' })}
        ${renderTextarea({ label: 'মেটা বিবরণ (সর্বোচ্চ ১৬০ অক্ষর)', name: 'seo_description', value: prod.seo?.description || '', help: 'অক্ষর গণনা: ' + bn((prod.seo?.description || '').length) + '/১৬০' })}
        ${renderImageUploader({ label: 'OG শেয়ার ছবি', name: 'seo_og_image', value: prod.seo?.og_image || '' })}
        <div class="tb-preview-box">
          <div class="tb-muted" style="font-size:11px;margin-bottom:4px;">Google সার্চ প্রিভিউ</div>
          <div id="tb-seo-prev-title" style="color:#1a0dab;font-size:17px;font-weight:600;">${esc(prod.seo?.title || prod.name || 'পণ্যের শিরোনাম')}</div>
          <div style="color:#006621;font-size:12px;">tayyibagro.com/product.html?slug=<span id="tb-seo-prev-slug">${esc(prod.slug || 'product')}</span></div>
          <div id="tb-seo-prev-desc" class="tb-muted" style="font-size:13px;">${esc(prod.seo?.description || prod.description || 'পণ্যের সংক্ষিপ্ত বিবরণ এখানে দেখাবে…')}</div>
        </div>`,
    }),
  ].join('');

  sideEl.innerHTML = `
    <div class="tb-card tb-stack">
      <h3 class="tb-card-title">প্রকাশ প্যানেল</h3>
      ${renderToggle({ label: 'পণ্য সক্রিয় রাখুন', name: 'is_active', checked: prod.is_active })}
      ${renderButton({ label: 'সংরক্ষণ করুন', variant: 'primary', icon: 'save', full: true, type: 'submit', id: 'tb-pform-save' })}
      ${renderButton({ label: 'সংরক্ষণ ও নতুন যোগ', variant: 'dark', full: true, id: 'tb-pform-save-new' })}
      ${renderButton({ label: 'বাতিল', variant: 'outline', full: true, id: 'tb-pform-cancel' })}
      ${isEdit ? `<a href="../product.html?id=${esc(prod.id)}" target="_blank" rel="noopener" class="tb-btn tb-btn--ghost tb-btn--full">পণ্য পেজ প্রিভিউ ${ic('external-link', 'tb-ic--sm')}</a>` : ''}
      <div class="tb-muted" style="font-size:12px;border-top:1px solid var(--bd);padding-top:10px;">
        সর্বশেষ সম্পাদনা: ${formatDate(prod.updated_at, true)}
      </div>
    </div>
    <div class="tb-card tb-stack">
      <h3 class="tb-card-title" style="font-size:15px;">পরিবর্তনের ইতিহাস</h3>
      <div class="tb-muted" style="font-size:12.5px;">
        ${(prod.history && prod.history.length)
          ? prod.history.map((h) => `<div>• ${esc(h.by)} — ${esc(h.note)} (${formatDate(h.at, true)})</div>`).join('')
          : '• প্রাথমিক তথ্য লোড করা হয়েছে'}
      </div>
    </div>`;

  const formEl = root.querySelector('#tb-product-form');
  bindFormWidgets(formEl);
  bindUploaders(formEl);
  if (window.Sortable) window.Sortable.create(formEl.querySelector('#tb-hl-list'));

  formEl.addEventListener('input', () => setUnsavedChanges(true));

  // পাইকারি MOQ টগল
  formEl.querySelector('[name="type"]')?.addEventListener('change', (e) => {
    formEl.querySelector('#tb-moq-wrap')?.classList.toggle('tb-hidden', e.target.value !== 'wholesale');
  });

  // ছাড় % অটো-গণনা
  const updateDisc = () => {
    const p = Number(formEl.querySelector('[name="price"]')?.value || 0);
    const o = Number(formEl.querySelector('[name="sale_price"]')?.value || 0);
    const el = formEl.querySelector('#tb-disc-preview');
    if (el) {
      el.textContent = o > p && p > 0 ? `স্বয়ংক্রিয় ছাড় ব্যাজ: ${bn(Math.round(((o - p) / o) * 100))}% ছাড়` : '';
    }
  };
  formEl.querySelector('[name="price"]')?.addEventListener('input', updateDisc);
  formEl.querySelector('[name="sale_price"]')?.addEventListener('input', updateDisc);
  updateDisc();

  // SEO প্রিভিউ লাইভ আপডেট
  formEl.querySelector('[name="seo_title"]')?.addEventListener('input', (e) => {
    formEl.querySelector('#tb-seo-prev-title').textContent = e.target.value || formEl.querySelector('[name="name"]').value;
  });
  formEl.querySelector('[name="seo_description"]')?.addEventListener('input', (e) => {
    formEl.querySelector('#tb-seo-prev-desc').textContent = e.target.value;
  });

  // হাইলাইট ও স্পেসিফিকেশন যোগ/মোছা
  formEl.querySelector('#tb-add-hl-btn')?.addEventListener('click', () => {
    const div = document.createElement('div');
    div.className = 'tb-sort-item';
    div.dataset.sortItem = '';
    div.setAttribute('draggable', 'true');
    div.innerHTML = `<div class="tb-row" style="flex:1;"><span class="tb-drag-handle">${ic('grip-vertical', 'tb-ic--sm')}</span>
      <input type="text" class="tb-input" data-hl-input placeholder="নতুন হাইলাইট লিখুন" style="min-height:36px;flex:1;"></div>
      <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-rm-hl>${ic('trash-2', 'tb-ic--sm')}</button>`;
    formEl.querySelector('#tb-hl-list').appendChild(div);
  });

  formEl.addEventListener('click', (e) => {
    if (e.target.closest('[data-rm-hl]')) e.target.closest('.tb-sort-item')?.remove();
    if (e.target.closest('[data-rm-spec]')) e.target.closest('.tb-spec-row')?.remove();
  });

  formEl.querySelector('#tb-add-spec-btn')?.addEventListener('click', () => {
    const div = document.createElement('div');
    div.className = 'tb-form-row tb-spec-row';
    div.innerHTML = `<input type="text" class="tb-input" data-spec-k placeholder="বৈশিষ্ট্য">
      <div class="tb-row" style="flex-wrap:nowrap;">
        <input type="text" class="tb-input" data-spec-v placeholder="মান">
        <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-rm-spec>${ic('trash-2', 'tb-ic--sm')}</button>
      </div>`;
    formEl.querySelector('#tb-specs-list').appendChild(div);
  });

  formEl.querySelector('#tb-gen-variants-btn')?.addEventListener('click', () => {
    const attr = formEl.querySelector('[name="var_attr"]').value.trim() || 'ধরন';
    const vals = formEl.querySelector('[name="var_vals"]').value.split(',').map((s) => s.trim()).filter(Boolean);
    const baseSku = formEl.querySelector('[name="sku"]').value.trim() || 'TB';
    const basePrice = Number(formEl.querySelector('[name="price"]').value || 0);
    if (!vals.length) return showToast('ভ্যারিয়েন্ট মান কমা দিয়ে লিখুন', { type: 'warn' });
    formEl.querySelector('#tb-variants-tbody').innerHTML = vals.map((v, i) => `
      <tr data-variant-row data-attr-k="${esc(attr)}" data-attr-v="${esc(v)}">
        <td>${esc(attr)}: ${esc(v)}</td>
        <td><input type="text" class="tb-input tb-mono" data-v-sku value="${esc(baseSku)}-${i + 1}" style="min-height:36px;"></td>
        <td><input type="number" class="tb-input" data-v-price value="${basePrice}" style="min-height:36px;"></td>
        <td><input type="number" class="tb-input" data-v-stock value="10" style="min-height:36px;"></td>
      </tr>`).join('');
  });

  const saveProduct = async (createAnother = false) => {
    const name = formEl.querySelector('[name="name"]').value.trim();
    const price = Number(formEl.querySelector('[name="price"]').value || 0);
    if (!name) return showToast('পণ্যের নাম লিখুন', { type: 'err' });
    if (price <= 0) return showToast('দাম ০ এর বেশি হতে হবে', { type: 'err' });

    const payload = {
      name,
      slug: formEl.querySelector('[name="slug"]').value.trim() || slugify(name),
      sku: formEl.querySelector('[name="sku"]').value.trim() || `TB-${Date.now().toString().slice(-4)}`,
      type: formEl.querySelector('[name="type"]').value,
      moq: Number(formEl.querySelector('[name="moq"]').value || 1),
      unit: formEl.querySelector('[name="unit"]').value.trim() || 'টি',
      description: formEl.querySelector('[name="description"]').value,
      price,
      sale_price: Number(formEl.querySelector('[name="sale_price"]').value || 0) || null,
      stock: Number(formEl.querySelector('[name="stock"]').value || 0),
      low_stock_at: Number(formEl.querySelector('[name="low_stock_at"]').value || 10),
      availability: formEl.querySelector('[name="availability"]').value,
      images: JSON.parse(formEl.querySelector('[name="images"]').value || '[]'),
      highlights: [...formEl.querySelectorAll('[data-hl-input]')].map((i) => i.value.trim()).filter(Boolean),
      specs: [...formEl.querySelectorAll('.tb-spec-row')].map((r) => ({
        k: r.querySelector('[data-spec-k]').value.trim(),
        v: r.querySelector('[data-spec-v]').value.trim(),
      })).filter((s) => s.k),
      variants: [...formEl.querySelectorAll('[data-variant-row]')].map((tr) => ({
        attrs: { [tr.dataset.attrK || 'ধরন']: tr.dataset.attrV || tr.children[0].textContent },
        sku: tr.querySelector('[data-v-sku]').value,
        price: Number(tr.querySelector('[data-v-price]').value || 0),
        stock: Number(tr.querySelector('[data-v-stock]').value || 0),
      })),
      category_ids: [...formEl.querySelectorAll('[name="category_ids"]:checked')].map((c) => Number(c.value)),
      brand_id: formEl.querySelector('[name="brand_id"]').value,
      tags: JSON.parse(formEl.querySelector('[name="tags"]').value || '[]'),
      related_ids: [...formEl.querySelectorAll('[name="related_ids"]:checked')].map((c) => Number(c.value)),
      is_featured: formEl.querySelector('[name="is_featured"]').checked,
      is_best_seller: formEl.querySelector('[name="is_best_seller"]').checked,
      is_new: formEl.querySelector('[name="is_new"]').checked,
      is_active: formEl.querySelector('[name="is_active"]').checked,
      seo: {
        title: formEl.querySelector('[name="seo_title"]').value,
        description: formEl.querySelector('[name="seo_description"]').value,
        og_image: formEl.querySelector('[name="seo_og_image"]').value,
      },
      history: [
        { by: 'তানভীর আহমেদ', at: new Date().toISOString(), note: isEdit ? 'তথ্য হালনাগাদ' : 'নতুন পণ্য তৈরি' },
        ...(prod.history || []),
      ],
    };

    if (isEdit) {
      await api.update('products', prod.id, payload);
      showToast('পণ্য সফলভাবে হালনাগাদ হয়েছে');
    } else {
      await api.create('products', payload);
      showToast('নতুন পণ্য যোগ করা হয়েছে');
    }
    setUnsavedChanges(false);
    store.emit('data_changed', 'products');
    navigate(createAnother ? '/products/new' : '/products');
  };

  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    saveProduct(false);
  });
  formEl.querySelector('#tb-pform-save-new')?.addEventListener('click', () => saveProduct(true));
  formEl.querySelector('#tb-pform-cancel')?.addEventListener('click', () => navigate('/products'));
}

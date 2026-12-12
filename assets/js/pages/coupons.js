/* কুপন ও ডিসকাউন্ট (অধ্যায় ১০.৮ ও পরিশিষ্ট ক.৫) */

import { api } from '../core/api.js';
import { ic } from '../core/icons.js';
import { esc, bn, tk, formatDate } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderStatCard, renderStatusBadge, renderProgressBar, renderBadge } from '../components/card.js';
import { renderChart } from '../components/chart.js';
import { renderPageHeader, renderTabs, bindTabs, renderStepper } from '../components/misc.js';
import { renderInput, renderSelect, renderToggle, renderTextarea, bindFormWidgets } from '../components/form.js';
import { openOverlay, openConfirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';

function getCouponStatus(c) {
  if (!c.is_active) return 'inactive';
  const today = '2026-11-30';
  if (c.starts_at && c.starts_at > today) return 'scheduled';
  if (c.ends_at && c.ends_at < today) return 'expired';
  return 'active';
}

const COUPON_TYPES = [
  { id: 'percent', label: 'শতকরা (%)' },
  { id: 'fixed', label: 'নির্দিষ্ট অঙ্ক (৳)' },
  { id: 'free_delivery', label: 'ফ্রি ডেলিভারি' },
  { id: 'first_order', label: 'প্রথম অর্ডার' },
  { id: 'campaign', label: 'বিশেষ ক্যাম্পেইন' },
];

export async function mountCoupons(root) {
  let [coupons, products, categories, brands] = await Promise.all([
    api.list('coupons'),
    api.list('products'),
    api.list('categories'),
    api.list('brands'),
  ]);
  let activeTab = 'all';

  root.querySelector('#tb-coupons-head').innerHTML = renderPageHeader({
    title: 'কুপন ও ডিসকাউন্ট',
    subtitle: 'কুপন কোড, সময়সূচি, প্রযোজ্যতা ও ব্যবহার রিপোর্ট',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'কুপন' }],
    actionsHtml: renderButton({ label: 'নতুন কুপন তৈরি', variant: 'primary', icon: 'plus', id: 'tb-cp-add-btn' }),
  });

  const bodyEl = root.querySelector('#tb-coupons-body');

  function openCouponForm(coupon = null) {
    const c = coupon || {
      code: '', description: '', type: 'percent', value: 10, min_order: 500, max_discount: 500,
      starts_at: '2026-11-30', ends_at: '2026-12-31', usage_limit: 100, per_user_limit: 1,
      applies_to: { scope: 'all', products: [], categories: [], brands: [], exclude_products: [] },
      is_active: true,
    };

    openOverlay({
      title: coupon ? `সম্পাদনা: ${c.code}` : 'নতুন কুপন তৈরি',
      mode: 'drawer',
      size: 'lg',
      bodyHtml: `<form id="tb-cp-form" class="tb-stack">
        <!-- @csrf -->
        ${renderStepper({ steps: ['ধরন', 'কোড ও ছাড়', 'সীমা', 'প্রযোজ্যতা', 'প্রকাশ'], current: 0 })}
        <div class="tb-field">
          <span class="tb-label">১. কুপনের ধরন বাছাই করুন</span>
          <div class="tb-row">
            ${COUPON_TYPES.map((tp) => `
              <label class="tb-radio" style="padding:8px 12px;border:1px solid var(--bd);border-radius:var(--r-md);background:var(--surface-2);">
                <input type="radio" name="type" value="${tp.id}" ${c.type === tp.id ? 'checked' : ''}>
                <span>${esc(tp.label)}</span>
              </label>`).join('')}
          </div>
        </div>
        <div class="tb-form-row" style="align-items:end;">
          ${renderInput({ label: '২. কুপন কোড', name: 'code', value: c.code, required: true, placeholder: 'WINTER20' })}
          <div>${renderButton({ label: 'অটো কোড তৈরি', variant: 'outline', id: 'tb-cp-gen' })}</div>
        </div>
        ${renderTextarea({ label: 'বিবরণ', name: 'description', value: c.description })}
        <div class="tb-form-row tb-form-row--3">
          ${renderInput({ label: 'ছাড়ের মান (% বা ৳)', name: 'value', type: 'number', value: c.value })}
          ${renderInput({ label: 'সর্বোচ্চ ছাড় সীমা (৳)', name: 'max_discount', type: 'number', value: c.max_discount || '' })}
          ${renderInput({ label: 'ন্যূনতম অর্ডার (৳)', name: 'min_order', type: 'number', value: c.min_order || 0 })}
        </div>
        <div class="tb-form-row">
          ${renderInput({ label: '৩. শুরু তারিখ', name: 'starts_at', type: 'date', value: c.starts_at })}
          ${renderInput({ label: 'শেষ তারিখ', name: 'ends_at', type: 'date', value: c.ends_at })}
        </div>
        <div class="tb-form-row">
          ${renderInput({ label: 'মোট ব্যবহারের সীমা', name: 'usage_limit', type: 'number', value: c.usage_limit || 100 })}
          ${renderInput({ label: 'প্রতি গ্রাহকে সীমা', name: 'per_user_limit', type: 'number', value: c.per_user_limit || 1 })}
        </div>
        <div class="tb-form-row">
          ${renderSelect({
            label: '৪. প্রযোজ্যতা',
            name: 'scope',
            value: c.applies_to?.scope || 'all',
            options: [
              { value: 'all', label: 'সব পণ্যে প্রযোজ্য' },
              { value: 'categories', label: 'নির্দিষ্ট ক্যাটাগরি' },
              { value: 'brands', label: 'নির্দিষ্ট ব্র্যান্ড' },
              { value: 'products', label: 'নির্দিষ্ট পণ্য' },
            ],
          })}
          ${renderSelect({
            label: 'বাদ দেওয়া পণ্য (Exclude)',
            name: 'exclude_product',
            value: c.applies_to?.exclude_products?.[0] || '',
            options: [{ value: '', label: 'কোনোটি নয়' }, ...products.map((p) => ({ value: p.id, label: p.name }))],
          })}
        </div>
        <div class="tb-preview-box" id="tb-cp-summary" style="font-size:13.5px;font-weight:600;"></div>
        ${renderToggle({ label: '৫. কুপন সক্রিয় রাখুন', name: 'is_active', checked: c.is_active })}
      </form>`,
      footerHtml: `
        ${renderButton({ label: 'বাতিল', variant: 'ghost', attrs: 'data-close-overlay' })}
        ${renderButton({ label: 'সংরক্ষণ করুন', variant: 'primary', icon: 'save', id: 'tb-cp-save' })}`,
      onMount: (ov, close) => {
        const f = ov.querySelector('#tb-cp-form');
        bindFormWidgets(f);

        const updateSummary = () => {
          const code = f.querySelector('[name="code"]').value || 'CODE';
          const val = f.querySelector('[name="value"]').value || 0;
          const tp = f.querySelector('[name="type"]:checked')?.value || 'percent';
          const min = f.querySelector('[name="min_order"]').value || 0;
          const end = f.querySelector('[name="ends_at"]').value || '—';
          const unit = tp === 'percent' || tp === 'campaign' ? '%' : '৳';
          f.querySelector('#tb-cp-summary').textContent =
            `সারাংশ: ${code} — ${bn(val)}${unit} ছাড়, ন্যূনতম ৳${bn(min)}, ${end} পর্যন্ত`;
        };
        f.addEventListener('input', updateSummary);
        f.addEventListener('change', updateSummary);
        updateSummary();

        f.querySelector('#tb-cp-gen')?.addEventListener('click', () => {
          f.querySelector('[name="code"]').value = 'TB' + Math.random().toString(36).slice(2, 7).toUpperCase();
          updateSummary();
        });

        ov.querySelector('#tb-cp-save')?.addEventListener('click', async () => {
          const code = f.querySelector('[name="code"]').value.trim().toUpperCase();
          if (!code) return showToast('কুপন কোড লিখুন', { type: 'err' });
          const excl = f.querySelector('[name="exclude_product"]').value;
          const payload = {
            code,
            description: f.querySelector('[name="description"]').value,
            type: f.querySelector('[name="type"]:checked')?.value || 'percent',
            value: Number(f.querySelector('[name="value"]').value || 0),
            max_discount: Number(f.querySelector('[name="max_discount"]').value || 0) || null,
            min_order: Number(f.querySelector('[name="min_order"]').value || 0),
            starts_at: f.querySelector('[name="starts_at"]').value,
            ends_at: f.querySelector('[name="ends_at"]').value,
            usage_limit: Number(f.querySelector('[name="usage_limit"]').value || 100),
            per_user_limit: Number(f.querySelector('[name="per_user_limit"]').value || 1),
            applies_to: {
              scope: f.querySelector('[name="scope"]').value,
              products: [], categories: [], brands: [],
              exclude_products: excl ? [Number(excl)] : [],
            },
            is_active: f.querySelector('[name="is_active"]').checked,
          };
          if (coupon) {
            await api.update('coupons', coupon.id, payload);
            showToast('কুপন হালনাগাদ হয়েছে');
          } else {
            await api.create('coupons', { ...payload, used: 0, total_discount_given: 0 });
            showToast('নতুন কুপন তৈরি হয়েছে');
          }
          coupons = await api.list('coupons');
          close();
          render();
        });
      },
    });
  }

  function render() {
    const withStatus = coupons.map((c) => ({ ...c, _status: getCouponStatus(c) }));
    const totalUsed = withStatus.reduce((s, c) => s + Number(c.used || 0), 0);
    const totalDisc = withStatus.reduce((s, c) => s + Number(c.total_discount_given || 0), 0);
    const activeCount = withStatus.filter((c) => c._status === 'active').length;
    const topCoupon = [...withStatus].sort((a, b) => (b.used || 0) - (a.used || 0))[0];

    const filtered = activeTab === 'all' ? withStatus : withStatus.filter((c) => c._status === activeTab);

    bodyEl.innerHTML = `
      <div class="tb-card tb-card--compact" style="background:var(--warn-bg);border-color:var(--gold);">
        <div class="tb-row" style="font-size:13px;">
          ${ic('info', 'tb-ic--sm')}
          <span><strong>সংযোগ নোট:</strong> বিদ্যমান ফ্রন্টএন্ডের চেকআউট এখনো শুধু শতকরা কুপন (<code class="tb-mono">WELCOME10: 10</code>) বোঝে; বাকি ধরন ও সীমা ভবিষ্যতে ফ্রন্টএন্ডে যুক্ত হবে।</span>
        </div>
      </div>

      <div class="tb-stat-grid">
        ${renderStatCard({ label: 'মোট ব্যবহার', value: bn(totalUsed), icon: 'ticket-percent', tone: 'info' })}
        ${renderStatCard({ label: 'মোট ছাড় দেওয়া', value: tk(totalDisc), icon: 'tag', tone: 'gold' })}
        ${renderStatCard({ label: 'সক্রিয় কুপন', value: bn(activeCount), icon: 'check-circle', tone: 'ok' })}
        ${renderStatCard({ label: 'সর্বাধিক ব্যবহৃত', value: topCoupon?.code || '—', icon: 'star', tone: 'ok', sub: `${bn(topCoupon?.used || 0)} বার` })}
      </div>

      <div id="tb-cp-tabs"></div>

      ${activeTab === 'report' ? `
        <div class="tb-card tb-stack">
          <h2 class="tb-card-title">কুপন ব্যবহার রিপোর্ট</h2>
          <div class="tb-chart-box"><canvas id="tb-cp-chart" height="240"></canvas></div>
        </div>
      ` : `
        <div class="tb-card">
          <div class="tb-dt-scroll">
            <table class="tb-table">
              <thead>
                <tr><th>কোড</th><th>ধরন</th><th>ছাড়</th><th>ন্যূনতম অর্ডার</th><th>ব্যবহার</th><th>মেয়াদ</th><th>স্ট্যাটাস</th><th>সক্রিয়</th><th>অ্যাকশন</th></tr>
              </thead>
              <tbody>
                ${filtered.map((c) => `<tr>
                  <td>
                    <div class="tb-row" style="gap:6px;">
                      <strong class="tb-mono">${esc(c.code)}</strong>
                      <button type="button" class="tb-btn-ic" data-copy-cp="${esc(c.code)}" aria-label="কোড কপি">${ic('copy', 'tb-ic--sm')}</button>
                    </div>
                  </td>
                  <td>${renderBadge(COUPON_TYPES.find((t) => t.id === c.type)?.label || c.type, 'neutral')}</td>
                  <td class="tb-num"><strong>${c.type === 'percent' || c.type === 'campaign' ? `${bn(c.value)}%` : tk(c.value)}</strong></td>
                  <td class="tb-num">${tk(c.min_order)}</td>
                  <td style="min-width:130px;">
                    <div class="tb-muted" style="font-size:11.5px;margin-bottom:3px;">${bn(c.used)} / ${bn(c.usage_limit || 100)}</div>
                    ${renderProgressBar({ value: c.used, max: c.usage_limit || 100, tone: 'gold' })}
                  </td>
                  <td style="font-size:12px;">${esc(c.starts_at)} → ${esc(c.ends_at)}</td>
                  <td>${renderStatusBadge(c._status)}</td>
                  <td>
                    <label class="tb-toggle" style="min-height:32px;">
                      <input type="checkbox" data-cp-toggle="${c.id}" ${c.is_active ? 'checked' : ''} aria-label="সক্রিয়">
                      <span class="tb-toggle-track"></span>
                    </label>
                  </td>
                  <td>
                    <div class="tb-row" style="gap:4px;">
                      <button type="button" class="tb-btn-ic" data-cp-edit="${c.id}" aria-label="সম্পাদনা">${ic('pencil', 'tb-ic--sm')}</button>
                      <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-cp-del="${c.id}" aria-label="মুছুন">${ic('trash-2', 'tb-ic--sm')}</button>
                    </div>
                  </td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `}`;

    const tabsEl = bodyEl.querySelector('#tb-cp-tabs');
    tabsEl.innerHTML = renderTabs({
      activeId: activeTab,
      tabs: [
        { id: 'all', label: 'সব', count: withStatus.length },
        { id: 'active', label: 'সক্রিয়', count: withStatus.filter((c) => c._status === 'active').length },
        { id: 'scheduled', label: 'শিডিউলড', count: withStatus.filter((c) => c._status === 'scheduled').length },
        { id: 'expired', label: 'মেয়াদোত্তীর্ণ', count: withStatus.filter((c) => c._status === 'expired').length },
        { id: 'inactive', label: 'নিষ্ক্রিয়', count: withStatus.filter((c) => c._status === 'inactive').length },
        { id: 'report', label: 'কুপন রিপোর্ট' },
      ],
    });
    bindTabs(tabsEl, (id) => { activeTab = id; render(); });

    if (activeTab === 'report') {
      renderChart(bodyEl.querySelector('#tb-cp-chart'), {
        type: 'bar',
        labels: coupons.map((c) => c.code),
        datasets: [{ label: 'ব্যবহার সংখ্যা', data: coupons.map((c) => c.used || 0) }],
      });
    }
  }

  root.querySelector('#tb-cp-add-btn')?.addEventListener('click', () => openCouponForm(null));

  bodyEl.addEventListener('click', (e) => {
    const cp = e.target.closest('[data-copy-cp]');
    if (cp) {
      navigator.clipboard?.writeText(cp.dataset.copyCp);
      showToast(`কুপন "${cp.dataset.copyCp}" কপি হয়েছে`);
      return;
    }
    const ed = e.target.closest('[data-cp-edit]');
    if (ed) {
      const item = coupons.find((x) => x.id === Number(ed.dataset.cpEdit));
      if (item) openCouponForm(item);
      return;
    }
    const del = e.target.closest('[data-cp-del]');
    if (del) {
      const id = Number(del.dataset.cpDel);
      openConfirmDialog({
        title: 'কুপন মুছবেন?',
        message: 'এই কুপনটি মুছে ফেললে আর ফেরানো যাবে না।',
        onConfirm: async () => {
          await api.remove('coupons', id);
          coupons = await api.list('coupons');
          showToast('কুপন মুছে ফেলা হয়েছে', { type: 'err' });
          render();
        },
      });
    }
  });

  bodyEl.addEventListener('change', async (e) => {
    const tog = e.target.closest('[data-cp-toggle]');
    if (tog) {
      await api.update('coupons', Number(tog.dataset.cpToggle), { is_active: tog.checked });
      coupons = await api.list('coupons');
      showToast(tog.checked ? 'কুপন সক্রিয় হয়েছে' : 'কুপন নিষ্ক্রিয় হয়েছে');
      render();
    }
  });

  render();
}

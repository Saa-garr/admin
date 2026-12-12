/* পাইকারি ও অগ্রিম ব্যবস্থাপনা (অধ্যায় ১০.১৩) */

import { api } from '../core/api.js';
import { store } from '../core/store.js';
import { ic } from '../core/icons.js';
import { esc, bn, tk, formatDate } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderStatusBadge } from '../components/card.js';
import { renderPageHeader } from '../components/misc.js';
import { renderInput, renderTextarea, bindFormWidgets } from '../components/form.js';
import { openConfirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';

const DEFAULT_POLICY = {
  lock_days: 3,
  refund_percent: 20,
  terms: [
    'অগ্রিম পেমেন্টের দিন থেকে ৩ দিনের মধ্যে পণ্য নিতে হবে। যে দামে অগ্রিম করেছেন, ঠিক সেই দামেই পণ্য পাবেন (দাম লক থাকবে)।',
    'অগ্রিম করার ১ ঘণ্টা পরেও যদি বাজারে দাম কমে যায়, তবুও অগ্রিমের সময়ের দামেই পণ্য নিতে হবে।',
    'অর্ডার বাতিল করলে বা ৩ দিনের মধ্যে পণ্য না নিলে অগ্রিমের ২০% টাকা ফেরত দেওয়া হবে।',
  ],
};

export async function mountWholesale(root) {
  let [products, orders] = await Promise.all([api.list('products'), api.list('orders')]);
  let policy = store.get('wholesale_policy', DEFAULT_POLICY);

  root.querySelector('#tb-ws-head').innerHTML = renderPageHeader({
    title: 'পাইকারি ও অগ্রিম নীতি',
    subtitle: 'পাইকারি পণ্যের MOQ, অগ্রিম মূল্য-লক শর্ত ও চলমান অগ্রিম অর্ডার',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'পাইকারি ও অগ্রিম' }],
  });

  const bodyEl = root.querySelector('#tb-ws-body');

  function render() {
    const wsProducts = products.filter((p) => p.type === 'wholesale');
    const advOrders = orders.filter((o) => o.order_type === 'wholesale');

    bodyEl.innerHTML = `
      <div class="tb-grid">
        <div class="tb-col-8 tb-stack">
          <div class="tb-card tb-stack">
            <h2 class="tb-card-title">চলমান অগ্রিম অর্ডার (মূল্য-লক কাউন্টডাউন)</h2>
            <div class="tb-dt-scroll">
              <table class="tb-table">
                <thead><tr><th>অর্ডার</th><th>গ্রাহক</th><th>পণ্য</th><th>অগ্রিম / বাকি</th><th>বাকি দিন</th><th>অবস্থা</th><th>অ্যাকশন</th></tr></thead>
                <tbody>
                  ${advOrders.map((o) => {
                    const diffDays = o.advance?.lock_until
                      ? Math.ceil((new Date(o.advance.lock_until) - new Date('2026-11-30T11:00:00+06:00')) / 86400000)
                      : 0;
                    const urgent = diffDays <= 1;
                    const advAmt = Number(o.advance?.amount || 0);
                    const refundAmt = Math.round((advAmt * Number(policy.refund_percent || 20)) / 100);
                    return `<tr>
                      <td><a href="#/orders/${esc(o.id)}" class="tb-mono" style="color:var(--g);font-weight:700;">#${esc(o.id)}</a></td>
                      <td>${esc(o.customer_name)}</td>
                      <td>${esc(o.items?.[0]?.name || 'পাইকারি')}</td>
                      <td class="tb-num"><div>${tk(advAmt)}</div><div class="tb-muted" style="font-size:11.5px;">বাকি: ${tk(o.total - advAmt)}</div></td>
                      <td>${renderStatusBadge(urgent ? 'cancelled' : 'advance', diffDays <= 0 ? 'আজ শেষ!' : `${bn(diffDays)} দিন`)}</td>
                      <td>${renderStatusBadge(o.status)}</td>
                      <td>
                        <div class="tb-row" style="gap:4px;">
                          <button type="button" class="tb-btn tb-btn--outline tb-btn--sm" data-extend-lock="${esc(o.id)}">+১ দিন</button>
                          <button type="button" class="tb-btn tb-btn--danger-outline tb-btn--sm" data-cancel-adv="${esc(o.id)}" data-refund="${refundAmt}">বাতিল</button>
                        </div>
                      </td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="tb-card tb-stack">
            <h2 class="tb-card-title">পাইকারি পণ্য তালিকা</h2>
            <div class="tb-dt-scroll">
              <table class="tb-table">
                <thead><tr><th>পণ্য</th><th>ন্যূনতম অর্ডার (MOQ)</th><th>একক</th><th>দাম</th><th>হালনাগাদ</th></tr></thead>
                <tbody>
                  ${wsProducts.map((p) => `<tr>
                    <td><a href="#/products/${p.id}/edit" style="font-weight:600;">${esc(p.name)}</a></td>
                    <td class="tb-num"><strong>${bn(p.moq || 1)}</strong></td>
                    <td>${esc(p.unit || 'একক')}</td>
                    <td class="tb-num">${tk(p.price)}</td>
                    <td>${formatDate(p.updated_at)}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="tb-col-4">
          <form id="tb-ws-policy-form" class="tb-card tb-stack">
            <!-- @csrf -->
            <h2 class="tb-card-title">অগ্রিম নীতি সম্পাদক</h2>
            <div class="tb-card tb-card--compact" style="background:var(--warn-bg);border-color:var(--gold);font-size:12.5px;">
              ${ic('alert-triangle', 'tb-ic--sm')} লেখা বা শতাংশ বদলালে <code class="tb-mono">refund.html</code>-এর "পাইকারি পণ্যে অগ্রিম পেমেন্ট" অংশটিও মিলিয়ে নিন।
            </div>
            ${renderInput({ label: 'মূল্য-লক দিন সংখ্যা (ADV_LOCK_DAYS)', name: 'lock_days', type: 'number', value: policy.lock_days })}
            ${renderInput({ label: 'বাতিলে ফেরতের শতাংশ (%)', name: 'refund_percent', type: 'number', value: policy.refund_percent })}
            ${renderTextarea({ label: 'শর্তাবলী তালিকা (ADV_TERMS — প্রতি লাইনে একটি)', name: 'terms', value: (policy.terms || []).join('\n'), rows: 6 })}
            ${renderButton({ label: 'নীতি সংরক্ষণ করুন', variant: 'primary', icon: 'save', full: true, type: 'submit' })}
          </form>
        </div>
      </div>`;

    const pf = bodyEl.querySelector('#tb-ws-policy-form');
    bindFormWidgets(pf);
    pf?.addEventListener('submit', (e) => {
      e.preventDefault();
      policy = {
        lock_days: Number(pf.querySelector('[name="lock_days"]').value || 3),
        refund_percent: Number(pf.querySelector('[name="refund_percent"]').value || 20),
        terms: pf.querySelector('[name="terms"]').value.split('\n').map((s) => s.trim()).filter(Boolean),
      };
      store.set('wholesale_policy', policy);
      showToast('পাইকারি অগ্রিম নীতি সংরক্ষিত হয়েছে');
      render();
    });
  }

  bodyEl.addEventListener('click', async (e) => {
    const ext = e.target.closest('[data-extend-lock]');
    if (ext) {
      const ord = orders.find((o) => o.id === ext.dataset.extendLock);
      if (!ord) return;
      const dt = new Date(ord.advance?.lock_until || Date.now());
      dt.setDate(dt.getDate() + 1);
      await api.update('orders', ord.id, { advance: { ...ord.advance, lock_until: dt.toISOString() } });
      orders = await api.list('orders');
      showToast(`অর্ডার #${ord.id} এর লক মেয়াদ ১ দিন বাড়ানো হয়েছে`);
      render();
      return;
    }

    const can = e.target.closest('[data-cancel-adv]');
    if (can) {
      const oid = can.dataset.cancelAdv;
      const refund = Number(can.dataset.refund || 0);
      openConfirmDialog({
        title: `অগ্রিম অর্ডার #${oid} বাতিল?`,
        message: `নীতি অনুযায়ী (${bn(policy.refund_percent)}%) গ্রাহককে ${tk(refund)} ফেরত দিতে হবে। নিশ্চিত?`,
        confirmLabel: 'বাতিল ও ফেরত নিশ্চিত',
        onConfirm: async () => {
          await api.update('orders', oid, { status: 'cancelled', status_code: -1 });
          orders = await api.list('orders');
          showToast(`অর্ডার বাতিল হয়েছে; ফেরতযোগ্য: ${tk(refund)}`, { type: 'warn' });
          render();
        },
      });
    }
  });

  render();
}

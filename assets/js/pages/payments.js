/* পেমেন্ট ও লেনদেন কন্ট্রোলার (অধ্যায় ১০.১১) */

import { api } from '../core/api.js';
import { getCurrentRoleId } from '../core/permissions.js';
import { ic } from '../core/icons.js';
import { esc, tk, formatDate } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderStatusBadge } from '../components/card.js';
import { renderPageHeader, renderTabs, bindTabs } from '../components/misc.js';
import { renderInput, renderTextarea, renderSelect, renderToggle, bindFormWidgets } from '../components/form.js';
import { openOverlay } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export async function mountPayments(root) {
  let [orders, payData] = await Promise.all([api.list('orders'), api.list('payments')]);
  let activeTab = 'transactions';

  root.querySelector('#tb-pay-head').innerHTML = renderPageHeader({
    title: 'পেমেন্ট ও লেনদেন',
    subtitle: 'TrxID যাচাই, পেমেন্ট পদ্ধতি সেটিংস ও রিফান্ড ব্যবস্থাপনা',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'পেমেন্ট' }],
    actionsHtml: activeTab === 'refunds' ? renderButton({ label: 'নতুন রিফান্ড', variant: 'primary', icon: 'plus', id: 'tb-refund-add' }) : '',
  });

  const bodyEl = root.querySelector('#tb-pay-body');
  const isSuperAdmin = getCurrentRoleId() === 'super_admin';

  function render() {
    const m = payData.methods || {};
    const refunds = payData.refunds || [];

    bodyEl.innerHTML = `
      <div id="tb-pay-tabs"></div>

      ${activeTab === 'transactions' ? `
        <div class="tb-card">
          <div class="tb-dt-scroll">
            <table class="tb-table">
              <thead><tr><th>তারিখ</th><th>অর্ডার</th><th>পদ্ধতি</th><th>পরিমাণ</th><th>TrxID</th><th>প্রেরক</th><th>স্ট্যাটাস</th><th>অ্যাকশন</th></tr></thead>
              <tbody>
                ${orders.map((o) => `<tr>
                  <td>${formatDate(o.created_at, true)}</td>
                  <td><a href="#/orders/${esc(o.id)}" class="tb-mono" style="color:var(--g);font-weight:700;">#${esc(o.id)}</a></td>
                  <td>${esc((o.payment?.method || '').toUpperCase())}</td>
                  <td class="tb-num"><strong>${tk(o.payment?.amount || 0)}</strong></td>
                  <td class="tb-mono">${esc(o.payment?.trx_id || '—')}</td>
                  <td class="tb-mono">${esc(o.payment?.sender || '—')}</td>
                  <td>${renderStatusBadge(o.payment?.state || 'pending')}</td>
                  <td>
                    ${o.payment?.state === 'pending'
                      ? `<button type="button" class="tb-btn tb-btn--dark tb-btn--sm" data-verify-pay="${esc(o.id)}">যাচাই করুন</button>`
                      : '<span class="tb-muted">—</span>'}
                  </td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : activeTab === 'methods' ? `
        <form id="tb-pay-methods-form" class="tb-stack">
          <!-- @csrf -->
          <div class="tb-card tb-card--compact" style="background:var(--info-bg);border-color:var(--info);">
            <div class="tb-row" style="font-size:13px;">
              ${ic('lock', 'tb-ic--sm')}
              <span><strong>নিরাপত্তা নোট:</strong> গেটওয়ে কী ও সিক্রেট সার্ভারে এনক্রিপ্টেড থাকবে, ফ্রন্টএন্ডে কখনো যাবে না। ("দেখান" শুধু Super Admin-এর জন্য)</span>
            </div>
          </div>

          <div class="tb-grid-3">
            <div class="tb-card tb-stack">
              <div class="tb-between">
                <h3 class="tb-card-title" style="font-size:16px;">ক্যাশ অন ডেলিভারি</h3>
                ${renderToggle({ name: 'cod_enabled', checked: m.cod?.enabled })}
              </div>
              ${renderTextarea({ label: 'গ্রাহককে দেখানো নির্দেশনা', name: 'cod_inst', value: m.cod?.instructions || '' })}
            </div>

            <div class="tb-card tb-stack">
              <div class="tb-between">
                <h3 class="tb-card-title" style="font-size:16px;">বিকাশ (bKash)</h3>
                ${renderToggle({ name: 'bkash_enabled', checked: m.bkash?.enabled })}
              </div>
              ${renderInput({ label: 'বিকাশ নম্বর', name: 'bkash_no', value: m.bkash?.number || '' })}
              ${renderSelect({ label: 'টাইপ', name: 'bkash_type', value: m.bkash?.account_type || 'পার্সোনাল', options: ['পার্সোনাল', 'মার্চেন্ট'] })}
              ${renderToggle({ label: 'TrxID বাধ্যতামূলক', name: 'bkash_trx', checked: m.bkash?.trx_required !== false })}
              ${renderTextarea({ label: 'নির্দেশনা', name: 'bkash_inst', value: m.bkash?.instructions || '', rows: 2 })}
              <div class="tb-field">
                <span class="tb-label">গেটওয়ে API কী (মাস্ক করা)</span>
                <div class="tb-input-group">
                  <input type="password" class="tb-input tb-mono" id="tb-bkash-key" value="${esc(m.bkash?.api_key_masked || '••••8942')}" readonly>
                  ${isSuperAdmin ? `<button type="button" class="tb-input-addon" data-reveal-secret="tb-bkash-key">দেখান</button>` : ''}
                </div>
              </div>
            </div>

            <div class="tb-card tb-stack">
              <div class="tb-between">
                <h3 class="tb-card-title" style="font-size:16px;">ব্যাংক ট্রান্সফার</h3>
                ${renderToggle({ name: 'bank_enabled', checked: m.bank?.enabled })}
              </div>
              ${renderInput({ label: 'ব্যাংকের নাম', name: 'bank_name', value: m.bank?.bank_name || '' })}
              ${renderInput({ label: 'অ্যাকাউন্টের নাম', name: 'bank_ac', value: m.bank?.account_name || '' })}
              ${renderInput({ label: 'অ্যাকাউন্ট নম্বর', name: 'bank_no', value: m.bank?.account_no || '' })}
              ${renderInput({ label: 'শাখা', name: 'bank_branch', value: m.bank?.branch || '' })}
              ${renderToggle({ label: 'TrxID বাধ্যতামূলক', name: 'bank_trx', checked: m.bank?.trx_required !== false })}
            </div>
          </div>

          <div class="tb-row" style="justify-content:flex-end;">
            ${renderButton({ label: 'পদ্ধতি সেটিংস সংরক্ষণ', variant: 'primary', icon: 'save', type: 'submit' })}
          </div>
        </form>
      ` : `
        <div class="tb-card tb-stack">
          <div class="tb-between">
            <h3 class="tb-card-title">রিফান্ড তালিকা</h3>
            ${renderButton({ label: 'রিফান্ড যোগ করুন', variant: 'primary', size: 'sm', icon: 'plus', id: 'tb-add-refund-btn' })}
          </div>
          <div class="tb-dt-scroll">
            <table class="tb-table">
              <thead><tr><th>তারিখ</th><th>অর্ডার</th><th>গ্রাহক</th><th>কারণ</th><th>পরিমাণ</th><th>পদ্ধতি</th><th>অবস্থা</th></tr></thead>
              <tbody>
                ${refunds.map((rf) => `<tr>
                  <td>${formatDate(rf.created_at, true)}</td>
                  <td class="tb-mono">#${esc(rf.order_id)}</td>
                  <td>${esc(rf.customer_name)}</td>
                  <td>${esc(rf.reason)}</td>
                  <td class="tb-num"><strong>${tk(rf.amount)}</strong></td>
                  <td>${esc(rf.method)}</td>
                  <td>${renderStatusBadge(rf.state)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `}`;

    const tabsEl = bodyEl.querySelector('#tb-pay-tabs');
    tabsEl.innerHTML = renderTabs({
      activeId: activeTab,
      tabs: [
        { id: 'transactions', label: 'লেনদেন', count: orders.length },
        { id: 'methods', label: 'পদ্ধতি সেটিংস' },
        { id: 'refunds', label: 'রিফান্ড', count: refunds.length },
      ],
    });
    bindTabs(tabsEl, (id) => { activeTab = id; render(); });

    const mf = bodyEl.querySelector('#tb-pay-methods-form');
    if (mf) {
      bindFormWidgets(mf);
      mf.addEventListener('submit', async (e) => {
        e.preventDefault();
        payData = {
          ...payData,
          methods: {
            cod: { ...m.cod, enabled: mf.querySelector('[name="cod_enabled"]').checked, instructions: mf.querySelector('[name="cod_inst"]').value },
            bkash: {
              ...m.bkash,
              enabled: mf.querySelector('[name="bkash_enabled"]').checked,
              number: mf.querySelector('[name="bkash_no"]').value,
              account_type: mf.querySelector('[name="bkash_type"]').value,
              trx_required: mf.querySelector('[name="bkash_trx"]').checked,
              instructions: mf.querySelector('[name="bkash_inst"]').value,
            },
            bank: {
              ...m.bank,
              enabled: mf.querySelector('[name="bank_enabled"]').checked,
              bank_name: mf.querySelector('[name="bank_name"]').value,
              account_name: mf.querySelector('[name="bank_ac"]').value,
              account_no: mf.querySelector('[name="bank_no"]').value,
              branch: mf.querySelector('[name="bank_branch"]').value,
              trx_required: mf.querySelector('[name="bank_trx"]').checked,
            },
          },
        };
        await api.replaceAll('payments', payData);
        showToast('পেমেন্ট পদ্ধতি সেটিংস সংরক্ষিত হয়েছে');
      });
    }
  }

  bodyEl.addEventListener('click', async (e) => {
    const vBtn = e.target.closest('[data-verify-pay]');
    if (vBtn) {
      const oid = vBtn.dataset.verifyPay;
      const ord = orders.find((o) => o.id === oid);
      if (!ord) return;
      await api.update('orders', oid, { payment: { ...ord.payment, state: 'verified' } });
      orders = await api.list('orders');
      showToast(`অর্ডার #${oid} পেমেন্ট যাচাই সম্পন্ন হয়েছে`);
      render();
      return;
    }

    const revBtn = e.target.closest('[data-reveal-secret]');
    if (revBtn) {
      const inp = document.getElementById(revBtn.dataset.revealSecret);
      if (inp) {
        const isPw = inp.type === 'password';
        inp.type = isPw ? 'text' : 'password';
        revBtn.textContent = isPw ? 'লুকান' : 'দেখান';
      }
      return;
    }

    if (e.target.closest('#tb-add-refund-btn')) {
      openOverlay({
        title: 'রিফান্ড এন্ট্রি করুন',
        size: 'sm',
        bodyHtml: `<form id="tb-rf-form" class="tb-stack">
          ${renderInput({ label: 'অর্ডার নম্বর', name: 'order_id', value: 'TB-10025', required: true })}
          ${renderInput({ label: 'গ্রাহকের নাম', name: 'customer_name', required: true })}
          ${renderInput({ label: 'পরিমাণ (৳)', name: 'amount', type: 'number', required: true })}
          ${renderSelect({ label: 'পদ্ধতি', name: 'method', options: ['bkash', 'bank', 'cash'] })}
          ${renderTextarea({ label: 'কারণ', name: 'reason', required: true })}
        </form>`,
        footerHtml: renderButton({ label: 'রিফান্ড সংরক্ষণ', variant: 'primary', id: 'tb-rf-save' }),
        onMount: (ov, close) => {
          ov.querySelector('#tb-rf-save')?.addEventListener('click', async () => {
            const f = ov.querySelector('#tb-rf-form');
            const rf = {
              id: Date.now(),
              order_id: f.querySelector('[name="order_id"]').value,
              customer_name: f.querySelector('[name="customer_name"]').value || 'গ্রাহক',
              amount: Number(f.querySelector('[name="amount"]').value || 0),
              method: f.querySelector('[name="method"]').value,
              reason: f.querySelector('[name="reason"]').value || 'রিফান্ড',
              state: 'refunded',
              created_at: new Date().toISOString(),
            };
            payData = { ...payData, refunds: [rf, ...(payData.refunds || [])] };
            await api.replaceAll('payments', payData);
            close();
            showToast('রিফান্ড রেকর্ড সংরক্ষিত হয়েছে');
            render();
          });
        },
      });
    }
  });

  render();
}

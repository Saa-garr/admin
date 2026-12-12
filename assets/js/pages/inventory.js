/* ইনভেন্টরি ও স্টক ব্যবস্থাপনা (অধ্যায় ১০.৫) */

import { api } from '../core/api.js';
import { store } from '../core/store.js';
import { ic } from '../core/icons.js';
import { esc, bn, tk, formatDate } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderStatCard, renderStatusBadge } from '../components/card.js';
import { renderPageHeader, renderTabs, bindTabs } from '../components/misc.js';
import { renderSelect, renderInput, renderTextarea, bindFormWidgets } from '../components/form.js';
import { openOverlay } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export async function mountInventory(root, { query = {} } = {}) {
  let products = await api.list('products');
  let movements = await api.list('stock_movements');
  let activeTab = query.tab || 'all';

  root.querySelector('#tb-inv-head').innerHTML = renderPageHeader({
    title: 'ইনভেন্টরি ও স্টক',
    subtitle: 'স্টক পরিমাণ, ইনলাইন আপডেট, স্টক ইন/আউট ও ইতিহাস',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'ইনভেন্টরি' }],
    actionsHtml: `
      ${renderButton({ label: 'সতর্কতা সীমা', variant: 'outline', icon: 'bell', size: 'sm', id: 'tb-inv-alert-btn' })}
      ${renderButton({ label: 'বাল্ক CSV আপডেট', variant: 'outline', icon: 'upload', size: 'sm', id: 'tb-inv-csv-btn' })}
    `,
  });

  const bodyEl = root.querySelector('#tb-inv-body');

  function openStockModal(product, defaultType = 'in') {
    openOverlay({
      title: `স্টক ${defaultType === 'in' ? 'যোগ (Stock In)' : 'কমানো (Stock Out)'} — ${product.name}`,
      bodyHtml: `<form id="tb-stock-form" class="tb-stack">
        <!-- @csrf -->
        <div class="tb-form-row">
          ${renderSelect({ label: 'ধরন', name: 'type', value: defaultType, options: [{ value: 'in', label: 'Stock In (যোগ)' }, { value: 'out', label: 'Stock Out (বিয়োগ)' }] })}
          ${renderInput({ label: 'পরিমাণ', name: 'qty', type: 'number', value: '5', required: true })}
        </div>
        ${renderSelect({ label: 'কারণ', name: 'reason', value: defaultType === 'in' ? 'ক্রয়' : 'বিক্রয়', options: ['ক্রয়', 'বিক্রয়', 'ক্ষতি', 'রিটার্ন'] })}
        ${renderTextarea({ label: 'নোট', name: 'note', placeholder: 'ব্যাচ নম্বর বা মন্তব্য লিখুন…' })}
      </form>`,
      footerHtml: `
        ${renderButton({ label: 'বাতিল', variant: 'ghost', attrs: 'data-close-overlay' })}
        ${renderButton({ label: 'সংরক্ষণ', variant: 'primary', icon: 'save', id: 'tb-stock-save' })}`,
      onMount: (ov, close) => {
        const f = ov.querySelector('#tb-stock-form');
        bindFormWidgets(f);
        ov.querySelector('#tb-stock-save')?.addEventListener('click', async () => {
          const type = f.querySelector('[name="type"]').value;
          const qty = Math.max(1, Number(f.querySelector('[name="qty"]').value || 0));
          const reason = f.querySelector('[name="reason"]').value;
          const note = f.querySelector('[name="note"]').value;
          const before = Number(product.stock || 0);
          const after = type === 'in' ? before + qty : Math.max(0, before - qty);

          await api.update('products', product.id, {
            stock: after,
            availability: after <= 0 ? 'out_of_stock' : 'in_stock',
          });
          await api.create('stock_movements', {
            product_id: product.id,
            product_name: product.name,
            type,
            qty,
            before,
            after,
            reason,
            note,
            by: 'তানভীর আহমেদ',
          });

          products = await api.list('products');
          movements = await api.list('stock_movements');
          store.emit('data_changed', 'products');
          close();
          showToast(`স্টক আপডেট: ${bn(before)} → ${bn(after)}`);
          render();
        });
      },
    });
  }

  function render() {
    const lowList = products.filter((p) => Number(p.stock || 0) > 0 && Number(p.stock || 0) <= Number(p.low_stock_at || 10));
    const outList = products.filter((p) => Number(p.stock || 0) <= 0);
    const totalStockValue = products.reduce((s, p) => s + Number(p.price || 0) * Number(p.stock || 0), 0);

    const list = activeTab === 'low' ? lowList : activeTab === 'out' ? outList : products;

    bodyEl.innerHTML = `
      <div class="tb-stat-grid">
        ${renderStatCard({ label: 'মোট পণ্য', value: bn(products.length), icon: 'package', tone: 'info' })}
        ${renderStatCard({ label: 'কম স্টক', value: bn(lowList.length), icon: 'alert-triangle', tone: 'gold' })}
        ${renderStatCard({ label: 'স্টক শেষ', value: bn(outList.length), icon: 'alert-circle', tone: 'err' })}
        ${renderStatCard({ label: 'মোট স্টক মূল্য', value: tk(totalStockValue), icon: 'warehouse', tone: 'ok' })}
      </div>

      <div id="tb-inv-tabs"></div>

      ${activeTab === 'history' ? `
        <div class="tb-card">
          <div class="tb-dt-scroll">
            <table class="tb-table">
              <thead><tr><th>তারিখ</th><th>পণ্য</th><th>ধরন</th><th>পরিমাণ</th><th>আগে → পরে</th><th>কারণ</th><th>কে করেছে</th></tr></thead>
              <tbody>
                ${movements.map((m) => `<tr>
                  <td>${formatDate(m.created_at, true)}</td>
                  <td><strong>${esc(m.product_name)}</strong><div class="tb-muted" style="font-size:12px;">${esc(m.note || '')}</div></td>
                  <td>${renderStatusBadge(m.type === 'in' ? 'active' : 'cancelled', m.type === 'in' ? 'Stock In' : 'Stock Out')}</td>
                  <td class="tb-num"><strong>${bn(m.qty)}</strong></td>
                  <td class="tb-num">${bn(m.before)} → <strong>${bn(m.after)}</strong></td>
                  <td>${esc(m.reason)}</td>
                  <td>${esc(m.by)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="tb-card">
          <div class="tb-dt-scroll">
            <table class="tb-table">
              <thead><tr><th>পণ্য</th><th>SKU</th><th>বর্তমান স্টক (±)</th><th>সতর্কতা সীমা</th><th>অবস্থা</th><th>অ্যাকশন</th></tr></thead>
              <tbody>
                ${list.map((p) => {
                  const st = Number(p.stock || 0);
                  const state = st <= 0 ? 'out_of_stock' : st <= (p.low_stock_at || 10) ? 'low_stock' : 'in_stock';
                  return `<tr>
                    <td><strong>${esc(p.name)}</strong></td>
                    <td class="tb-mono">${esc(p.sku)}</td>
                    <td>
                      <div class="tb-row" style="gap:4px;flex-wrap:nowrap;">
                        <button type="button" class="tb-page-btn" data-step-stock="${p.id}" data-delta="-1" aria-label="১ কমান">−</button>
                        <input type="number" class="tb-input tb-num" value="${st}" data-inline-stock="${p.id}" style="width:76px;min-height:36px;text-align:center;">
                        <button type="button" class="tb-page-btn" data-step-stock="${p.id}" data-delta="1" aria-label="১ বাড়ান">+</button>
                      </div>
                    </td>
                    <td class="tb-num">${bn(p.low_stock_at || 10)}</td>
                    <td>${renderStatusBadge(state)}</td>
                    <td>
                      <div class="tb-row" style="gap:4px;">
                        <button type="button" class="tb-btn tb-btn--outline tb-btn--sm" data-modal-stock="${p.id}" data-stype="in">+ ইন</button>
                        <button type="button" class="tb-btn tb-btn--outline tb-btn--sm" data-modal-stock="${p.id}" data-stype="out">− আউট</button>
                      </div>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `}`;

    const tabsEl = bodyEl.querySelector('#tb-inv-tabs');
    tabsEl.innerHTML = renderTabs({
      activeId: activeTab,
      tabs: [
        { id: 'all', label: 'সব স্টক', count: products.length },
        { id: 'low', label: 'কম স্টক', count: lowList.length },
        { id: 'out', label: 'স্টক শেষ', count: outList.length },
        { id: 'history', label: 'স্টক ইতিহাস', count: movements.length },
      ],
    });
    bindTabs(tabsEl, (id) => { activeTab = id; render(); });
  }

  bodyEl.addEventListener('click', async (e) => {
    const stepBtn = e.target.closest('[data-step-stock]');
    if (stepBtn) {
      const id = Number(stepBtn.dataset.stepStock);
      const delta = Number(stepBtn.dataset.delta);
      const p = products.find((x) => x.id === id);
      if (!p) return;
      const before = Number(p.stock || 0);
      const after = Math.max(0, before + delta);
      await api.update('products', id, { stock: after, availability: after <= 0 ? 'out_of_stock' : 'in_stock' });
      products = await api.list('products');
      store.emit('data_changed', 'products');
      render();
      return;
    }

    const modBtn = e.target.closest('[data-modal-stock]');
    if (modBtn) {
      const p = products.find((x) => x.id === Number(modBtn.dataset.modalStock));
      if (p) openStockModal(p, modBtn.dataset.stype);
    }
  });

  bodyEl.addEventListener('change', async (e) => {
    const inp = e.target.closest('[data-inline-stock]');
    if (inp) {
      const id = Number(inp.dataset.inlineStock);
      const after = Math.max(0, Number(inp.value || 0));
      await api.update('products', id, { stock: after, availability: after <= 0 ? 'out_of_stock' : 'in_stock' });
      products = await api.list('products');
      showToast('স্টক হালনাগাদ হয়েছে');
      render();
    }
  });

  root.querySelector('#tb-inv-alert-btn')?.addEventListener('click', () => {
    openOverlay({
      title: 'কম-স্টক সতর্কতা সেটিং',
      bodyHtml: `<div class="tb-stack">
        ${renderInput({ label: 'গ্লোবাল কম-স্টক সীমা', name: 'global_low', type: 'number', value: '10' })}
        <label class="tb-check"><input type="checkbox" checked><span>কম স্টক হলে ড্যাশবোর্ডে লাল সতর্কতা ও বিজ্ঞপ্তি দেখান</span></label>
      </div>`,
      footerHtml: renderButton({ label: 'সংরক্ষণ', variant: 'primary', attrs: 'data-close-overlay', id: 'tb-save-alert' }),
      onMount: (ov) => ov.querySelector('#tb-save-alert')?.addEventListener('click', () => showToast('সতর্কতা সেটিং সংরক্ষিত হয়েছে')),
    });
  });

  root.querySelector('#tb-inv-csv-btn')?.addEventListener('click', () => {
    openOverlay({
      title: 'বাল্ক স্টক আপডেট (CSV)',
      bodyHtml: `<div class="tb-stack">
        <p class="tb-muted" style="font-size:13px;">ফরম্যাট: <code class="tb-mono">SKU, stock</code> (যেমন: TA-GHEE-500, 50)</p>
        <input type="file" accept=".csv" class="tb-input">
      </div>`,
      footerHtml: renderButton({ label: 'আপলোড ও আপডেট', variant: 'primary', attrs: 'data-close-overlay', id: 'tb-csv-go' }),
      onMount: (ov) => ov.querySelector('#tb-csv-go')?.addEventListener('click', () => showToast('CSV থেকে স্টক আপডেট সিমুলেটেড হয়েছে')),
    });
  });

  render();
}

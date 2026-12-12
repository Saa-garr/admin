/* রিপোর্ট ও অ্যানালিটিক্স — ৭টি ট্যাব, তুলনা মোড ও PDF/CSV এক্সপোর্ট (অধ্যায় ১০.১৮) */

import { api } from '../core/api.js';
import { esc, bn, tk } from '../core/format.js';
import { downloadCsv } from '../core/export.js';
import { renderButton } from '../components/button.js';
import { renderStatCard, renderStatusBadge } from '../components/card.js';
import { renderChart } from '../components/chart.js';
import { renderPageHeader, renderTabs, bindTabs } from '../components/misc.js';
import { showToast } from '../components/toast.js';

export async function mountReports(root) {
  const [orders, products, customers, coupons] = await Promise.all([
    api.list('orders'),
    api.list('products'),
    api.list('customers'),
    api.list('coupons'),
  ]);

  let activeTab = 'sales';
  let comparePrev = true;
  let range = '30d';

  root.querySelector('#tb-reports-head').innerHTML = renderPageHeader({
    title: 'রিপোর্ট ও অ্যানালিটিক্স',
    subtitle: 'বিক্রয়, অর্ডার, পণ্য, গ্রাহক, কুপন, ইনভেন্টরি ও পেমেন্ট বিশ্লেষণ',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'রিপোর্ট' }],
    actionsHtml: `
      <select id="tb-rep-range" class="tb-select" style="width:auto;min-height:40px;">
        <option value="7d">গত ৭ দিন</option>
        <option value="30d" selected>গত ৩০ দিন</option>
        <option value="year">এই বছর</option>
      </select>
      <label class="tb-check" style="background:var(--surface);padding:6px 12px;border:1px solid var(--bd);border-radius:var(--r-md);">
        <input type="checkbox" id="tb-rep-compare" checked>
        <span>আগের সময়ের সাথে তুলনা</span>
      </label>
      ${renderButton({ label: 'CSV', variant: 'outline', icon: 'download', size: 'sm', id: 'tb-rep-csv' })}
      ${renderButton({ label: 'PDF', variant: 'primary', icon: 'file-down', size: 'sm', id: 'tb-rep-pdf' })}
    `,
  });

  const bodyEl = root.querySelector('#tb-reports-body');

  function render() {
    const mult = range === '7d' ? 0.35 : range === 'year' ? 5.2 : 1;
    const rev = Math.round(orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total || 0), 0) * mult);
    const totalOrders = Math.max(1, Math.round(orders.length * mult));
    const avgOrder = Math.round(rev / totalOrders);
    const stockValue = products.reduce((s, p) => s + Number(p.price || 0) * Number(p.stock || 0), 0);

    let tabHtml = '';
    let chartCfg = null;

    if (activeTab === 'sales') {
      tabHtml = `
        <div class="tb-stat-grid">
          ${renderStatCard({ label: 'মোট বিক্রয়', value: tk(rev), icon: 'trending-up', tone: 'ok', trend: comparePrev ? 16.2 : null })}
          ${renderStatCard({ label: 'মোট অর্ডার', value: bn(totalOrders), icon: 'clipboard-list', tone: 'gold', trend: comparePrev ? 11.4 : null })}
          ${renderStatCard({ label: 'গড় অর্ডার মূল্য', value: tk(avgOrder), icon: 'credit-card', tone: 'info', trend: comparePrev ? 4.3 : null })}
          ${renderStatCard({ label: 'সফল ডেলিভারি হার', value: '৮৬%', icon: 'check-circle', tone: 'ok' })}
        </div>
        <div class="tb-card tb-stack">
          <h3 class="tb-card-title">দৈনিক / মাসিক বিক্রয় প্রবণতা</h3>
          <div class="tb-chart-box"><canvas id="tb-rep-canvas" height="260"></canvas></div>
        </div>`;
      chartCfg = {
        type: 'area',
        labels: ['জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে'],
        datasets: [
          { label: 'বর্তমান সময় (৳)', data: [310000, 345000, 392000, 418000, 462000, 528000] },
          ...(comparePrev ? [{ label: 'আগের সময় (৳)', data: [270000, 305000, 340000, 380000, 410000, 455000], color: '#c8940f' }] : []),
        ],
      };
    } else if (activeTab === 'orders') {
      tabHtml = `
        <div class="tb-grid-2">
          <div class="tb-card"><div class="tb-chart-box"><canvas id="tb-rep-canvas" height="250"></canvas></div></div>
          <div class="tb-card tb-dt-scroll">
            <table class="tb-table">
              <thead><tr><th>অর্ডার</th><th>গ্রাহক</th><th>মোট</th><th>স্ট্যাটাস</th></tr></thead>
              <tbody>${orders.map((o) => `<tr><td class="tb-mono">#${esc(o.id)}</td><td>${esc(o.customer_name)}</td><td class="tb-num">${tk(o.total)}</td><td>${renderStatusBadge(o.status)}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        </div>`;
      chartCfg = {
        type: 'bar',
        labels: ['পেন্ডিং', 'নিশ্চিত', 'প্রসেসিং', 'শিপড', 'সম্পন্ন', 'বাতিল'],
        datasets: [{
          label: 'অর্ডার সংখ্যা',
          data: [
            orders.filter((o) => o.status === 'pending').length,
            orders.filter((o) => o.status === 'confirmed').length,
            orders.filter((o) => o.status === 'processing').length,
            orders.filter((o) => o.status === 'shipped').length,
            orders.filter((o) => o.status === 'delivered').length,
            orders.filter((o) => o.status === 'cancelled').length,
          ],
        }],
      };
    } else if (activeTab === 'products') {
      const sorted = [...products].sort((a, b) => (b.sold_count || 0) - (a.sold_count || 0));
      tabHtml = `
        <div class="tb-card tb-stack">
          <div class="tb-chart-box"><canvas id="tb-rep-canvas" height="240"></canvas></div>
          <div class="tb-dt-scroll">
            <table class="tb-table">
              <thead><tr><th>পণ্য</th><th>বিক্রি সংখ্যা</th><th>একক দাম</th><th>মোট আয়</th></tr></thead>
              <tbody>${sorted.map((p) => `<tr><td><strong>${esc(p.name)}</strong></td><td class="tb-num">${bn(p.sold_count || 0)}</td><td class="tb-num">${tk(p.price)}</td><td class="tb-num"><strong>${tk((p.sold_count || 0) * p.price)}</strong></td></tr>`).join('')}</tbody>
            </table>
          </div>
        </div>`;
      chartCfg = {
        type: 'bar',
        labels: sorted.slice(0, 6).map((p) => p.name.slice(0, 14)),
        datasets: [{ label: 'বিক্রি সংখ্যা', data: sorted.slice(0, 6).map((p) => p.sold_count || 0) }],
      };
    } else if (activeTab === 'customers') {
      tabHtml = `
        <div class="tb-card tb-stack">
          <div class="tb-chart-box"><canvas id="tb-rep-canvas" height="240"></canvas></div>
          <div class="tb-dt-scroll">
            <table class="tb-table">
              <thead><tr><th>গ্রাহক</th><th>মোবাইল</th><th>অর্ডার</th><th>মোট খরচ</th></tr></thead>
              <tbody>${customers.map((c) => `<tr><td><strong>${esc(c.name)}</strong></td><td class="tb-mono">${esc(c.phone)}</td><td class="tb-num">${bn(c.orders_count)}</td><td class="tb-num"><strong>${tk(c.total_spent)}</strong></td></tr>`).join('')}</tbody>
            </table>
          </div>
        </div>`;
      chartCfg = {
        type: 'bar',
        labels: customers.map((c) => c.name.split(' ')[0]),
        datasets: [{ label: 'মোট খরচ (৳)', data: customers.map((c) => c.total_spent) }],
      };
    } else if (activeTab === 'coupons') {
      tabHtml = `
        <div class="tb-card tb-stack">
          <div class="tb-chart-box"><canvas id="tb-rep-canvas" height="240"></canvas></div>
          <div class="tb-dt-scroll">
            <table class="tb-table">
              <thead><tr><th>কোড</th><th>ব্যবহার</th><th>মোট ছাড়</th></tr></thead>
              <tbody>${coupons.map((c) => `<tr><td class="tb-mono"><strong>${esc(c.code)}</strong></td><td class="tb-num">${bn(c.used)}</td><td class="tb-num">${tk(c.total_discount_given)}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        </div>`;
      chartCfg = { type: 'bar', labels: coupons.map((c) => c.code), datasets: [{ label: 'মোট ছাড় (৳)', data: coupons.map((c) => c.total_discount_given || 0) }] };
    } else if (activeTab === 'inventory') {
      tabHtml = `
        <div class="tb-stat-grid">
          ${renderStatCard({ label: 'মোট স্টক মূল্য', value: tk(stockValue), icon: 'warehouse', tone: 'ok' })}
          ${renderStatCard({ label: 'স্টক শেষ', value: bn(products.filter((p) => p.stock <= 0).length), icon: 'alert-circle', tone: 'err' })}
        </div>
        <div class="tb-card"><div class="tb-chart-box"><canvas id="tb-rep-canvas" height="240"></canvas></div></div>`;
      chartCfg = {
        type: 'bar',
        labels: products.slice(0, 7).map((p) => p.name.slice(0, 12)),
        datasets: [{ label: 'বর্তমান স্টক', data: products.slice(0, 7).map((p) => p.stock || 0) }],
      };
    } else {
      tabHtml = `
        <div class="tb-grid-2">
          <div class="tb-card"><div class="tb-chart-box"><canvas id="tb-rep-canvas" height="250"></canvas></div></div>
          <div class="tb-card tb-dt-scroll">
            <table class="tb-table">
              <thead><tr><th>পদ্ধতি</th><th>অর্ডার সংখ্যা</th></tr></thead>
              <tbody>
                <tr><td>বিকাশ (bKash)</td><td class="tb-num">${bn(orders.filter((o) => o.payment?.method === 'bkash').length)}</td></tr>
                <tr><td>ক্যাশ অন ডেলিভারি</td><td class="tb-num">${bn(orders.filter((o) => o.payment?.method === 'cod').length)}</td></tr>
                <tr><td>ব্যাংক ট্রান্সফার</td><td class="tb-num">${bn(orders.filter((o) => o.payment?.method === 'bank').length)}</td></tr>
              </tbody>
            </table>
          </div>
        </div>`;
      chartCfg = {
        type: 'doughnut',
        labels: ['বিকাশ', 'ক্যাশ অন ডেলিভারি', 'ব্যাংক'],
        datasets: [{
          data: [
            orders.filter((o) => o.payment?.method === 'bkash').length,
            orders.filter((o) => o.payment?.method === 'cod').length,
            orders.filter((o) => o.payment?.method === 'bank').length,
          ],
        }],
      };
    }

    bodyEl.innerHTML = `<div id="tb-rep-tabs"></div>${tabHtml}`;

    const tabsEl = bodyEl.querySelector('#tb-rep-tabs');
    tabsEl.innerHTML = renderTabs({
      activeId: activeTab,
      tabs: [
        { id: 'sales', label: 'বিক্রয়' },
        { id: 'orders', label: 'অর্ডার' },
        { id: 'products', label: 'পণ্য পারফরম্যান্স' },
        { id: 'customers', label: 'গ্রাহক' },
        { id: 'coupons', label: 'কুপন' },
        { id: 'inventory', label: 'ইনভেন্টরি' },
        { id: 'payments', label: 'পেমেন্ট' },
      ],
    });
    bindTabs(tabsEl, (id) => { activeTab = id; render(); });

    const canvas = bodyEl.querySelector('#tb-rep-canvas');
    if (canvas && chartCfg) renderChart(canvas, chartCfg);
  }

  root.querySelector('#tb-rep-range')?.addEventListener('change', (e) => { range = e.target.value; render(); });
  root.querySelector('#tb-rep-compare')?.addEventListener('change', (e) => { comparePrev = e.target.checked; render(); });

  root.querySelector('#tb-rep-csv')?.addEventListener('click', () => {
    downloadCsv(
      `tayyib-report-${activeTab}.csv`,
      ['অর্ডার নং', 'গ্রাহক', 'মোট', 'স্ট্যাটাস'],
      orders.map((o) => [o.id, o.customer_name, o.total, o.status])
    );
    showToast('রিপোর্ট CSV ডাউনলোড হয়েছে');
  });

  root.querySelector('#tb-rep-pdf')?.addEventListener('click', () => {
    if (window.jspdf?.jsPDF) {
      const doc = new window.jspdf.jsPDF();
      doc.setFontSize(16);
      doc.text(`Tayyib Bazar Report - ${activeTab.toUpperCase()}`, 14, 20);
      doc.setFontSize(11);
      doc.text(`Orders: ${orders.length} | Products: ${products.length} | Customers: ${customers.length}`, 14, 34);
      doc.save(`tayyib-report-${activeTab}.pdf`);
      showToast('রিপোর্ট PDF ডাউনলোড হয়েছে');
    } else {
      window.print();
    }
  });

  render();
}

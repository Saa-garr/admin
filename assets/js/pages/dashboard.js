/* ড্যাশবোর্ড ওভারভিউ পেজ কন্ট্রোলার — অধ্যায় ৯ অনুযায়ী সকল স্ট্যাট, চার্ট, টেবিল ও উইজেট */

import { api } from '../core/api.js';
import { store } from '../core/store.js';
import { ic } from '../core/icons.js';
import { esc, bn, tk, formatDate } from '../core/format.js';
import { downloadCsv } from '../core/export.js';
import { renderButton } from '../components/button.js';
import { renderStatCard, renderMiniStat, renderStatusBadge, renderProgressBar } from '../components/card.js';
import { renderChart } from '../components/chart.js';
import { renderTabs, bindTabs, renderEmptyState, renderTableSkeleton } from '../components/misc.js';
import { showToast } from '../components/toast.js';

const SALES_SERIES = {
  daily: {
    labels: ['২৪ নভে', '২৫ নভে', '২৬ নভে', '২৭ নভে', '২৮ নভে', '২৯ নভে', '৩০ নভে'],
    data: [14200, 18900, 21400, 48500, 92000, 24500, 34800],
  },
  weekly: {
    labels: ['সপ্তাহ ১', 'সপ্তাহ ২', 'সপ্তাহ ৩', 'সপ্তাহ ৪'],
    data: [112000, 148000, 176500, 254300],
  },
  monthly: {
    labels: ['জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে'],
    data: [310000, 345000, 392000, 418000, 462000, 528000],
  },
  yearly: {
    labels: ['২০২২', '২০২৩', '২০২৪', '২০২৫', '২০২৬'],
    data: [1450000, 2180000, 3040000, 4120000, 5280000],
  },
};

export async function mountDashboard(root, { query = {} } = {}) {
  const bodyEl = root.querySelector('#tb-dash-body');
  const actionsEl = root.querySelector('#tb-dash-actions');
  if (!bodyEl || !actionsEl) return;

  let range = query.range || '30d';
  let chartPeriod = 'daily';
  let reportTab = 'monthly';

  actionsEl.innerHTML = `
    <select id="tb-dash-range" class="tb-select" style="width:auto;min-height:40px;" aria-label="তারিখের পরিসর">
      <option value="today">আজ</option>
      <option value="7d">গত ৭ দিন</option>
      <option value="30d" selected>গত ৩০ দিন</option>
      <option value="year">এই বছর</option>
      <option value="custom">কাস্টম তারিখ</option>
    </select>
    ${renderButton({ label: 'কাস্টমাইজ', variant: 'outline', icon: 'sliders-horizontal', size: 'sm', id: 'tb-dash-widgets-btn' })}
    ${renderButton({ label: 'রিপোর্ট ডাউনলোড', variant: 'primary', icon: 'download', size: 'sm', id: 'tb-dash-export-btn' })}
  `;

  // স্কেলেটন লোডিং অবস্থা প্রদর্শন
  bodyEl.innerHTML = `<div class="tb-card">${renderTableSkeleton(4, 4)}</div>`;

  let products = [];
  let orders = [];
  let customers = [];
  let coupons = [];
  let messages = [];
  let widgets = [];

  try {
    [products, orders, customers, coupons, messages, widgets] = await Promise.all([
      api.list('products'),
      api.list('orders'),
      api.list('customers'),
      api.list('coupons'),
      api.list('messages'),
      api.list('widgets'),
    ]);
  } catch (err) {
    bodyEl.innerHTML = renderEmptyState({
      icon: 'alert-circle',
      title: 'ড্যাশবোর্ড ডেটা লোড করা যায়নি',
      description: err.message,
      actionLabel: 'আবার চেষ্টা করুন',
      actionId: 'tb-dash-retry',
    });
    return;
  }

  const savedWidgets = store.get('widgets_config');
  const widgetList = (Array.isArray(savedWidgets) && savedWidgets.length ? savedWidgets : widgets)
    .filter((w) => w.visible !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const multiplier = range === 'today' ? 0.14 : range === '7d' ? 0.35 : range === 'year' ? 5.2 : 1;

  const totalRevenue = Math.round(
    orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total || 0), 0) * multiplier
  );
  const totalOrdersCount = Math.max(1, Math.round(orders.length * multiplier));
  const pendingOrders = orders.filter((o) => o.status === 'pending').length;
  const processingOrders = orders.filter((o) => ['confirmed', 'processing', 'shipped'].includes(o.status)).length;
  const deliveredOrders = orders.filter((o) => o.status === 'delivered').length;
  const cancelledOrders = orders.filter((o) => o.status === 'cancelled').length;

  const lowStockItems = products.filter((p) => Number(p.stock || 0) > 0 && Number(p.stock || 0) <= Number(p.low_stock_at || 10));
  const outStockItems = products.filter((p) => Number(p.stock || 0) <= 0);
  const activeCoupons = coupons.filter((c) => c.is_active).length;
  const totalDiscount = coupons.reduce((s, c) => s + Number(c.total_discount_given || 0), 0);

  const pendingBkash = orders.filter((o) => o.payment?.state === 'pending' && o.payment?.method === 'bkash');
  const unreadMsgs = messages.filter((m) => !m.read);
  const advanceOrders = orders.filter((o) => o.order_type === 'wholesale' && o.advance?.lock_until);

  const widgetRenderers = {
    quick_actions: () => `
      <div class="tb-card tb-card--compact">
        <div class="tb-between">
          <strong style="font-size:var(--fs-sm);">দ্রুত অ্যাকশন</strong>
          <div class="tb-row">
            <a href="#/products/new" class="tb-btn tb-btn--outline-gold tb-btn--sm">${ic('plus', 'tb-ic--sm')} <span>নতুন পণ্য</span></a>
            <a href="#/orders" class="tb-btn tb-btn--outline tb-btn--sm">${ic('plus', 'tb-ic--sm')} <span>অর্ডার দেখুন</span></a>
            <a href="#/coupons" class="tb-btn tb-btn--outline tb-btn--sm">${ic('ticket-percent', 'tb-ic--sm')} <span>কুপন</span></a>
            <a href="#/homepage" class="tb-btn tb-btn--outline tb-btn--sm">${ic('image', 'tb-ic--sm')} <span>ব্যানার</span></a>
            <a href="#/inventory" class="tb-btn tb-btn--outline tb-btn--sm">${ic('package', 'tb-ic--sm')} <span>স্টক আপডেট</span></a>
          </div>
        </div>
      </div>`,

    kpi_stats: () => `
      <div class="tb-stat-grid">
        ${renderStatCard({ label: 'মোট আয়', value: tk(totalRevenue), icon: 'trending-up', tone: 'ok', trend: 18.4, sub: 'আগের সময়ের চেয়ে' })}
        ${renderStatCard({ label: 'মোট অর্ডার', value: bn(totalOrdersCount), icon: 'clipboard-list', tone: 'gold', trend: 12.1, sub: 'সকল ব্র্যান্ড' })}
        ${renderStatCard({ label: 'মোট পণ্য', value: bn(products.length), icon: 'package', tone: 'info', trend: 5.0, sub: 'সক্রিয় ও পাইকারি' })}
        ${renderStatCard({ label: 'মোট গ্রাহক', value: bn(customers.length), icon: 'users', tone: 'ok', trend: 9.6, sub: 'নিবন্ধিত মোবাইল' })}
      </div>`,

    order_status_mini: () => `
      <div class="tb-stat-grid">
        ${renderMiniStat({ label: 'পেন্ডিং অর্ডার', value: bn(pendingOrders), icon: 'clock', href: '#/orders?status=pending' })}
        ${renderMiniStat({ label: 'প্রসেসিং / শিপড', value: bn(processingOrders), icon: 'truck', href: '#/orders?status=processing' })}
        ${renderMiniStat({ label: 'সম্পন্ন অর্ডার', value: bn(deliveredOrders), icon: 'check-circle', href: '#/orders?status=delivered' })}
        ${renderMiniStat({ label: 'বাতিল অর্ডার', value: bn(cancelledOrders), icon: 'ban', href: '#/orders?status=cancelled' })}
      </div>`,

    alert_mini: () => `
      <div class="tb-stat-grid">
        ${renderMiniStat({ label: 'কম স্টক', value: bn(lowStockItems.length), icon: 'alert-triangle', alertDot: lowStockItems.length > 0, href: '#/inventory?tab=low' })}
        ${renderMiniStat({ label: 'স্টক শেষ', value: bn(outStockItems.length), icon: 'alert-circle', alertDot: outStockItems.length > 0, href: '#/inventory?tab=out' })}
        ${renderMiniStat({ label: 'সক্রিয় কুপন', value: bn(activeCoupons), icon: 'ticket-percent', href: '#/coupons' })}
        ${renderMiniStat({ label: 'মোট ছাড় দেওয়া হয়েছে', value: tk(totalDiscount), icon: 'tag', href: '#/coupons' })}
      </div>`,

    sales_overview_chart: () => `
      <div class="tb-card" style="height:100%;">
        <div class="tb-card-head">
          <div>
            <h2 class="tb-card-title">বিক্রয় ওভারভিউ</h2>
            <p class="tb-card-sub">সময়কাল অনুযায়ী মোট বিক্রয় প্রবণতা</p>
          </div>
          <div class="tb-row" id="tb-sales-period-btns">
            ${['daily', 'weekly', 'monthly', 'yearly'].map((p) => {
              const lbl = { daily: 'দৈনিক', weekly: 'সাপ্তাহিক', monthly: 'মাসিক', yearly: 'বার্ষিক' }[p];
              return `<button type="button" class="tb-btn tb-btn--sm ${chartPeriod === p ? 'tb-btn--dark' : 'tb-btn--outline'}" data-period="${p}">${lbl}</button>`;
            }).join('')}
          </div>
        </div>
        <div class="tb-chart-box"><canvas id="tb-dash-sales-canvas" height="250"></canvas></div>
      </div>`,

    brand_sales_donut: () => `
      <div class="tb-card" style="height:100%;">
        <div class="tb-card-head">
          <div>
            <h2 class="tb-card-title">ব্র্যান্ড অনুযায়ী বিক্রয়</h2>
            <p class="tb-card-sub">৪টি ব্র্যান্ডের অবদান</p>
          </div>
        </div>
        <div class="tb-chart-box"><canvas id="tb-dash-brand-canvas" height="250"></canvas></div>
      </div>`,

    recent_orders: () => `
      <div class="tb-card" style="height:100%;">
        <div class="tb-card-head">
          <h2 class="tb-card-title">সাম্প্রতিক অর্ডার</h2>
          <a href="#/orders" class="tb-btn tb-btn--ghost tb-btn--sm">সব অর্ডার ${ic('arrow-right', 'tb-ic--sm')}</a>
        </div>
        ${orders.length ? `
          <div class="tb-dt-scroll">
            <table class="tb-table">
              <thead>
                <tr><th>অর্ডার নং</th><th>গ্রাহক</th><th>মোট</th><th>পেমেন্ট</th><th>স্ট্যাটাস</th></tr>
              </thead>
              <tbody>
                ${orders.slice(0, 5).map((o) => `
                  <tr>
                    <td><a href="#/orders/${esc(o.id)}" class="tb-mono" style="color:var(--g);font-weight:700;">#${esc(o.id)}</a></td>
                    <td>${esc(o.customer_name)}</td>
                    <td class="tb-num"><strong>${tk(o.total)}</strong></td>
                    <td>${renderStatusBadge(o.payment?.state || 'pending')}</td>
                    <td>${renderStatusBadge(o.status)}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>` : renderEmptyState({ icon: 'clipboard-list', title: 'কোনো সাম্প্রতিক অর্ডার নেই' })}
      </div>`,

    top_products: () => {
      const top = [...products].sort((a, b) => (b.sold_count || 0) - (a.sold_count || 0)).slice(0, 4);
      const maxSold = Math.max(1, top[0]?.sold_count || 1);
      return `
        <div class="tb-card" style="height:100%;">
          <div class="tb-card-head">
            <h2 class="tb-card-title">সর্বাধিক বিক্রিত পণ্য</h2>
            <a href="#/products" class="tb-btn tb-btn--ghost tb-btn--sm">সব পণ্য</a>
          </div>
          <div class="tb-stack" style="gap:14px;">
            ${top.map((p) => {
              const imgUrl = p.images?.[0]?.url ? `../${p.images[0].url}` : '../assets/img/logo-icon.png';
              return `
                <div style="display:flex;align-items:center;gap:12px;">
                  <img src="${esc(imgUrl)}" alt="" class="tb-dt-cell-thumb" loading="lazy">
                  <div style="flex:1;min-width:0;">
                    <div class="tb-clamp-2" style="font-weight:600;font-size:13.5px;">${esc(p.name)}</div>
                    <div class="tb-between tb-muted" style="font-size:12px;margin:2px 0 4px;">
                      <span>${bn(p.sold_count || 0)}টি বিক্রি</span>
                      <span>${tk(p.price)}</span>
                    </div>
                    ${renderProgressBar({ value: p.sold_count || 0, max: maxSold, tone: 'ok' })}
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>`;
    },

    period_report: () => `
      <div class="tb-card">
        <div class="tb-card-head">
          <div>
            <h2 class="tb-card-title">মাসিক ও বার্ষিক রিপোর্ট</h2>
            <p class="tb-card-sub">গত সময়ের সাথে তুলনামূলক বিক্রয় বিশ্লেষণ</p>
          </div>
          <div id="tb-dash-report-tabs"></div>
        </div>
        <div class="tb-grid-2">
          <div class="tb-chart-box"><canvas id="tb-dash-period-canvas" height="230"></canvas></div>
          <div class="tb-dt-scroll">
            <table class="tb-table" id="tb-dash-period-table"></table>
          </div>
        </div>
      </div>`,

    low_stock_list: () => `
      <div class="tb-card" style="height:100%;">
        <div class="tb-card-head">
          <h2 class="tb-card-title">কম ও শেষ স্টক পণ্য</h2>
          <a href="#/inventory" class="tb-btn tb-btn--ghost tb-btn--sm">ইনভেন্টরি</a>
        </div>
        <div class="tb-stack" style="gap:10px;">
          ${[...outStockItems, ...lowStockItems].slice(0, 4).map((p) => `
            <div class="tb-between" style="padding:8px 0;border-bottom:1px dashed var(--bd);">
              <div style="min-width:0;">
                <div style="font-weight:600;font-size:13.5px;">${esc(p.name)}</div>
                <div class="tb-muted" style="font-size:12px;">সীমা: ${bn(p.low_stock_at)} ${esc(p.unit || 'টি')}</div>
              </div>
              <div class="tb-row">
                ${renderStatusBadge(p.stock <= 0 ? 'out_of_stock' : 'low_stock', `${bn(p.stock)} বাকি`)}
              </div>
            </div>`).join('') || '<p class="tb-muted">সব পণ্যের স্টক পর্যাপ্ত আছে।</p>'}
        </div>
      </div>`,

    pending_payments: () => `
      <div class="tb-card" style="height:100%;">
        <div class="tb-card-head">
          <h2 class="tb-card-title">পেন্ডিং পেমেন্ট ভেরিফিকেশন</h2>
          <a href="#/payments" class="tb-btn tb-btn--ghost tb-btn--sm">সব লেনদেন</a>
        </div>
        <div class="tb-stack" style="gap:10px;">
          ${pendingBkash.map((o) => `
            <div class="tb-between" style="padding:8px 0;border-bottom:1px dashed var(--bd);">
              <div>
                <div style="font-weight:600;font-size:13.5px;">#${esc(o.id)} — ${esc(o.customer_name)}</div>
                <div class="tb-muted tb-mono" style="font-size:12px;">বিকাশ TrxID: ${esc(o.payment?.trx_id || '—')} · ${tk(o.payment?.amount)}</div>
              </div>
              <button type="button" class="tb-btn tb-btn--dark tb-btn--sm" data-verify-order="${esc(o.id)}">যাচাই করুন</button>
            </div>`).join('') || '<p class="tb-muted">কোনো পেন্ডিং বিকাশ যাচাই বাকি নেই।</p>'}
        </div>
      </div>`,

    unread_messages: () => `
      <div class="tb-card" style="height:100%;">
        <div class="tb-card-head">
          <h2 class="tb-card-title">অপঠিত মেসেজ</h2>
          <a href="#/messages" class="tb-btn tb-btn--ghost tb-btn--sm">ইনবক্স</a>
        </div>
        <div class="tb-stack" style="gap:10px;">
          ${unreadMsgs.map((m) => `
            <a href="#/messages" class="tb-between" style="padding:8px 0;border-bottom:1px dashed var(--bd);">
              <div style="min-width:0;">
                <div style="font-weight:700;font-size:13.5px;">${esc(m.name)} — ${esc(m.subject)}</div>
                <div class="tb-muted tb-clamp-2" style="font-size:12px;">${esc(m.body)}</div>
              </div>
              ${renderStatusBadge('pending', 'নতুন')}
            </a>`).join('') || '<p class="tb-muted">সব মেসেজ পড়া হয়েছে।</p>'}
        </div>
      </div>`,

    wholesale_advance: () => `
      <div class="tb-card" style="height:100%;">
        <div class="tb-card-head">
          <h2 class="tb-card-title">চলমান পাইকারি অগ্রিম (মূল্য-লক)</h2>
          <a href="#/wholesale" class="tb-btn tb-btn--ghost tb-btn--sm">পাইকারি নীতি</a>
        </div>
        <div class="tb-stack" style="gap:10px;">
          ${advanceOrders.map((o) => {
            const diffDays = Math.ceil((new Date(o.advance.lock_until) - new Date('2026-11-30T11:00:00+06:00')) / 86400000);
            const isUrgent = diffDays <= 1;
            return `
              <div class="tb-between" style="padding:8px 0;border-bottom:1px dashed var(--bd);">
                <div>
                  <div style="font-weight:600;font-size:13.5px;">#${esc(o.id)} · ${esc(o.customer_name)}</div>
                  <div class="tb-muted" style="font-size:12px;">অগ্রিম ${tk(o.advance.amount)} / মোট ${tk(o.total)}</div>
                </div>
                ${renderStatusBadge(isUrgent ? 'cancelled' : 'advance', diffDays <= 0 ? 'আজ শেষ দিন' : `${bn(diffDays)} দিন বাকি`)}
              </div>`;
          }).join('') || '<p class="tb-muted">কোনো চলমান অগ্রিম অর্ডার নেই।</p>'}
        </div>
      </div>`,
  };

  function renderDashboardBody() {
    bodyEl.innerHTML = `<div class="tb-grid">
      ${widgetList
        .map((w) => {
          const fn = widgetRenderers[w.id];
          if (!fn) return '';
          const colCls = w.cols === 8 ? 'tb-col-8' : w.cols === 4 ? 'tb-col-4' : w.cols === 6 ? 'tb-col-6' : 'tb-col-12';
          return `<div class="${colCls}" data-widget-id="${esc(w.id)}">${fn()}</div>`;
        })
        .join('')}
    </div>`;

    drawSalesChart();
    drawBrandDonut();
    drawPeriodReport();

    // দৈনিক/সাপ্তাহিক/মাসিক/বার্ষিক টগল
    bodyEl.querySelector('#tb-sales-period-btns')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-period]');
      if (!btn) return;
      chartPeriod = btn.dataset.period;
      bodyEl.querySelectorAll('#tb-sales-period-btns button').forEach((b) => {
        const active = b.dataset.period === chartPeriod;
        b.className = `tb-btn tb-btn--sm ${active ? 'tb-btn--dark' : 'tb-btn--outline'}`;
      });
      drawSalesChart();
    });

    // বিকাশ TrxID দ্রুত যাচাই
    bodyEl.querySelectorAll('[data-verify-order]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const oid = btn.dataset.verifyOrder;
        const ord = orders.find((o) => o.id === oid);
        if (!ord) return;
        await api.update('orders', oid, {
          payment: { ...ord.payment, state: 'verified' },
        });
        showToast(`অর্ডার #${oid} এর পেমেন্ট যাচাই সম্পন্ন হয়েছে`);
        store.emit('data_changed', 'orders');
        mountDashboard(root, { query: { range } });
      });
    });
  }

  function drawSalesChart() {
    const canvas = bodyEl.querySelector('#tb-dash-sales-canvas');
    if (!canvas) return;
    const s = SALES_SERIES[chartPeriod] || SALES_SERIES.daily;
    renderChart(canvas, {
      type: 'area',
      labels: s.labels,
      datasets: [{ label: 'বিক্রয় (৳)', data: s.data }],
    });
  }

  function drawBrandDonut() {
    const canvas = bodyEl.querySelector('#tb-dash-brand-canvas');
    if (!canvas) return;
    renderChart(canvas, {
      type: 'doughnut',
      labels: ['তাইয়্যিব এগ্রো', 'খাতা-কলম', 'নূর লিবাস', 'তাইয়্যিব টেক'],
      datasets: [{ data: [62, 14, 16, 8] }],
    });
  }

  function drawPeriodReport() {
    const tabsHost = bodyEl.querySelector('#tb-dash-report-tabs');
    const tableEl = bodyEl.querySelector('#tb-dash-period-table');
    const canvas = bodyEl.querySelector('#tb-dash-period-canvas');
    if (!tabsHost || !tableEl || !canvas) return;

    tabsHost.innerHTML = renderTabs({
      id: 'tb-rep-tabs',
      activeId: reportTab,
      tabs: [
        { id: 'monthly', label: 'মাসিক' },
        { id: 'yearly', label: 'বার্ষিক' },
      ],
    });
    bindTabs(tabsHost, (id) => {
      reportTab = id;
      updatePeriodContent();
    });

    const updatePeriodContent = () => {
      const isMonthly = reportTab === 'monthly';
      const labels = isMonthly ? SALES_SERIES.monthly.labels : SALES_SERIES.yearly.labels;
      const values = isMonthly ? SALES_SERIES.monthly.data : SALES_SERIES.yearly.data;

      renderChart(canvas, {
        type: 'bar',
        labels,
        datasets: [{ label: 'মোট বিক্রয় (৳)', data: values }],
      });

      tableEl.innerHTML = `
        <thead><tr><th>সময়কাল</th><th>বিক্রয়</th><th>গত সময়ের তুলনা</th></tr></thead>
        <tbody>
          ${labels.map((lbl, idx) => {
            const prev = values[idx - 1] || values[idx];
            const diff = idx === 0 ? 8 : Math.round(((values[idx] - prev) / prev) * 100);
            return `<tr>
              <td>${esc(lbl)}</td>
              <td class="tb-num"><strong>${tk(values[idx])}</strong></td>
              <td><span class="tb-trend tb-trend--${diff >= 0 ? 'up' : 'down'}">${diff >= 0 ? '+' : ''}${bn(diff)}%</span></td>
            </tr>`;
          }).join('')}
        </tbody>`;
    };
    updatePeriodContent();
  }

  renderDashboardBody();

  // টপ অ্যাকশন ইভেন্ট
  actionsEl.querySelector('#tb-dash-range')?.addEventListener('change', (e) => {
    range = e.target.value;
    mountDashboard(root, { query: { range } });
  });

  actionsEl.querySelector('#tb-dash-export-btn')?.addEventListener('click', () => {
    downloadCsv(
      'tayyib-bazar-dashboard-summary.csv',
      ['অর্ডার নং', 'গ্রাহক', 'ফোন', 'মোট (৳)', 'স্ট্যাটাস'],
      orders.map((o) => [o.id, o.customer_name, o.customer_phone, o.total, o.status])
    );
    showToast('ড্যাশবোর্ড রিপোর্ট CSV ডাউনলোড হয়েছে');
  });

  actionsEl.querySelector('#tb-dash-widgets-btn')?.addEventListener('click', () => {
    store.emit('open_widget_manager', true);
  });
}

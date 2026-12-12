/* অর্ডার তালিকা ও অর্ডার ডিটেইল কন্ট্রোলার (অধ্যায় ১০.৯) */

import { api } from '../core/api.js';
import { store } from '../core/store.js';
import { navigate } from '../core/router.js';
import { ic } from '../core/icons.js';
import { esc, bn, tk, formatDate } from '../core/format.js';
import { downloadCsv } from '../core/export.js';
import { renderButton } from '../components/button.js';
import { renderStatusBadge, renderTimeline, renderKeyValueList, renderBadge } from '../components/card.js';
import { mountDataTable } from '../components/data-table.js';
import { renderPageHeader, renderTabs, bindTabs } from '../components/misc.js';
import { renderSelect, renderInput, renderTextarea, bindFormWidgets } from '../components/form.js';
import { openOverlay, openConfirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export const ORDER_STATUS_META = [
  { id: 'pending', code: 0, label: 'পেন্ডিং', trackLabel: 'অর্ডার গৃহীত' },
  { id: 'confirmed', code: 1, label: 'নিশ্চিত', trackLabel: 'নিশ্চিত' },
  { id: 'processing', code: 2, label: 'প্রসেসিং', trackLabel: 'প্যাকিং' },
  { id: 'shipped', code: 3, label: 'শিপড', trackLabel: 'কুরিয়ারে' },
  { id: 'delivered', code: 4, label: 'ডেলিভারি সম্পন্ন', trackLabel: 'ডেলিভারি সম্পন্ন' },
  { id: 'cancelled', code: -1, label: 'বাতিল', trackLabel: 'বাতিল' },
  { id: 'returned', code: 5, label: 'রিটার্নড', trackLabel: 'রিটার্নড (ভবিষ্যৎ)' },
  { id: 'refunded', code: 6, label: 'রিফান্ডেড', trackLabel: 'রিফান্ডেড (ভবিষ্যৎ)' },
];

export async function mountOrdersList(root, { query = {} } = {}) {
  let orders = await api.list('orders');
  let activeStatus = query.status || 'all';

  root.querySelector('#tb-orders-head').innerHTML = renderPageHeader({
    title: 'অর্ডার ম্যানেজমেন্ট',
    subtitle: 'সব অর্ডার অনুসন্ধান, স্ট্যাটাস হালনাগাদ, ইনভয়েস ও বাল্ক ব্যবস্থাপনা',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'অর্ডার' }],
    actionsHtml: renderButton({ label: 'CSV এক্সপোর্ট', variant: 'outline', icon: 'download', size: 'sm', id: 'tb-ord-csv-btn' }),
  });

  const bodyEl = root.querySelector('#tb-orders-body');
  bodyEl.innerHTML = `<div id="tb-ord-tabs"></div><div id="tb-ord-table"></div>`;

  const counts = { all: orders.length };
  ORDER_STATUS_META.forEach((s) => {
    counts[s.id] = orders.filter((o) => o.status === s.id).length;
  });

  const tabsEl = bodyEl.querySelector('#tb-ord-tabs');
  tabsEl.innerHTML = renderTabs({
    activeId: activeStatus,
    tabs: [
      { id: 'all', label: 'সব', count: counts.all },
      ...ORDER_STATUS_META.map((s) => ({ id: s.id, label: s.label, count: counts[s.id] })),
    ],
  });

  const getFiltered = () => (activeStatus === 'all' ? orders : orders.filter((o) => o.status === activeStatus));

  const table = mountDataTable(bodyEl.querySelector('#tb-ord-table'), {
    searchPlaceholder: 'অর্ডার নং, নাম বা মোবাইল…',
    searchKeys: ['id', 'customer_name', 'customer_phone'],
    columns: [
      {
        key: 'id',
        label: 'অর্ডার নং',
        sortable: true,
        render: (r) => `<a href="#/orders/${esc(r.id)}" class="tb-mono" style="font-weight:700;color:var(--g);">#${esc(r.id)}</a>`,
      },
      { key: 'created_at', label: 'তারিখ', sortable: true, render: (r) => formatDate(r.created_at, true) },
      {
        key: 'customer_name',
        label: 'গ্রাহক',
        sortable: true,
        render: (r) => `<div><strong>${esc(r.customer_name)}</strong><div class="tb-muted tb-mono" style="font-size:12px;">${esc(r.customer_phone)}</div></div>`,
      },
      { key: 'items', label: 'পণ্য', render: (r) => `${bn((r.items || []).length)}টি` },
      { key: 'total', label: 'মোট', sortable: true, render: (r) => `<strong class="tb-num">${tk(r.total)}</strong>` },
      { key: 'payment', label: 'পেমেন্ট', render: (r) => renderStatusBadge(r.payment?.state || 'pending') },
      { key: 'status', label: 'স্ট্যাটাস', render: (r) => renderStatusBadge(r.status) },
    ],
    rows: getFiltered(),
    filters: [
      { key: 'order_type', label: 'ধরন', options: [{ value: 'retail', label: 'খুচরা' }, { value: 'wholesale', label: 'পাইকারি' }] },
      { key: 'brand_id', label: 'ব্র্যান্ড', options: [{ value: 'agro', label: 'তাইয়্যিব এগ্রো' }, { value: 'khata', label: 'খাতা-কলম' }, { value: 'noor', label: 'নূর লিবাস' }] },
    ],
    bulkActions: [
      { id: 'processing', label: 'প্রসেসিং করুন' },
      { id: 'delivered', label: 'সম্পন্ন করুন' },
      { id: 'print', label: 'ইনভয়েস প্রিন্ট' },
    ],
    renderActions: (r) => `
      <div class="tb-row" style="gap:4px;flex-wrap:nowrap;">
        <a href="#/orders/${esc(r.id)}" class="tb-btn tb-btn--outline tb-btn--sm">দেখুন</a>
      </div>`,
    onBulkAction: async (act, ids) => {
      if (act === 'print') {
        showToast(`${bn(ids.length)}টি ইনভয়েস প্রিন্টের জন্য প্রস্তুত`);
        window.print();
        return;
      }
      const meta = ORDER_STATUS_META.find((m) => m.id === act);
      await Promise.all(ids.map((id) => api.update('orders', id, { status: act, status_code: meta?.code ?? 2 })));
      orders = await api.list('orders');
      table.setRows(getFiltered());
      showToast(`${bn(ids.length)}টি অর্ডারের স্ট্যাটাস হালনাগাদ হয়েছে`);
      store.emit('data_changed', 'orders');
    },
  });

  bindTabs(tabsEl, (id) => {
    activeStatus = id;
    table.setRows(getFiltered());
  });

  root.querySelector('#tb-ord-csv-btn')?.addEventListener('click', () => {
    downloadCsv(
      'tayyib-orders.csv',
      ['অর্ডার নং', 'তারিখ', 'গ্রাহক', 'ফোন', 'মোট', 'স্ট্যাটাস'],
      getFiltered().map((o) => [o.id, o.created_at, o.customer_name, o.customer_phone, o.total, o.status])
    );
    showToast('অর্ডার তালিকা CSV ডাউনলোড হয়েছে');
  });
}

export async function mountOrderDetail(root, { params = {} } = {}) {
  const [orders, shippingData] = await Promise.all([api.list('orders'), api.list('shipping')]);
  const order = orders.find((o) => String(o.id) === String(params.id));

  if (!order) {
    root.innerHTML = `<div class="tb-page"><div class="tb-card"><h2>অর্ডার পাওয়া যায়নি</h2><a href="#/orders" class="tb-btn tb-btn--outline">তালিকায় ফিরুন</a></div></div>`;
    return;
  }

  const couriers = shippingData?.couriers || [];
  const headEl = root.querySelector('#tb-odetail-head');
  const bodyEl = root.querySelector('#tb-odetail-body');

  headEl.innerHTML = renderPageHeader({
    title: `অর্ডার #${order.id}`,
    subtitle: `তৈরি হয়েছে: ${formatDate(order.created_at, true)}`,
    breadcrumbs: [
      { label: 'ড্যাশবোর্ড', href: '#/dashboard' },
      { label: 'অর্ডার', href: '#/orders' },
      { label: `#${order.id}` },
    ],
    actionsHtml: `
      ${renderButton({ label: 'প্রিন্ট', variant: 'outline', icon: 'printer', size: 'sm', id: 'tb-ord-print' })}
      ${renderButton({ label: 'ইনভয়েস PDF', variant: 'outline-gold', icon: 'file-down', size: 'sm', id: 'tb-ord-pdf' })}
      ${renderButton({ label: 'বাতিল করুন', variant: 'danger-outline', icon: 'ban', size: 'sm', id: 'tb-ord-cancel' })}
      ${renderButton({ label: 'মুছুন', variant: 'danger', icon: 'trash-2', size: 'sm', id: 'tb-ord-delete' })}
    `,
  });

  const mainSteps = ORDER_STATUS_META.slice(0, 5);
  const currentIdx = mainSteps.findIndex((s) => s.id === order.status);
  const timelineSteps = mainSteps.map((s, idx) => ({
    title: `${s.label} (${s.trackLabel})`,
    meta: order.timeline?.[idx]?.at ? `${formatDate(order.timeline[idx].at, true)} · ${order.timeline[idx].by}` : (idx <= currentIdx ? 'সম্পন্ন' : 'অপেক্ষমাণ'),
    state: order.status === 'cancelled' && idx === 0 ? 'err' : idx < currentIdx ? 'done' : idx === currentIdx ? 'current' : 'pending',
  }));

  const canDeleteDirectly = ['cancelled', 'returned', 'refunded'].includes(order.status);

  bodyEl.innerHTML = `
    <div class="tb-grid">
      <div class="tb-col-8 tb-stack">
        <div class="tb-card tb-stack">
          <div class="tb-between">
            <h2 class="tb-card-title">অর্ডার স্ট্যাটাস টাইমলাইন</h2>
            ${renderStatusBadge(order.status)}
          </div>
          ${renderTimeline(timelineSteps)}
          <div class="tb-form-row" style="align-items:end;border-top:1px solid var(--bd);padding-top:14px;">
            ${renderSelect({
              label: 'স্ট্যাটাস পরিবর্তন করুন',
              name: 'next_status',
              value: order.status,
              options: ORDER_STATUS_META.map((s) => ({ value: s.id, label: `${s.label} (কোড ${s.code})` })),
            })}
            <div class="tb-stack" style="gap:8px;">
              <label class="tb-check"><input type="checkbox" id="tb-ord-notify" checked><span>গ্রাহককে SMS/ইমেইল বিজ্ঞপ্তি পাঠান</span></label>
              ${renderButton({ label: 'স্ট্যাটাস আপডেট করুন', variant: 'primary', id: 'tb-ord-status-save' })}
            </div>
          </div>
        </div>

        <div class="tb-card tb-stack">
          <h2 class="tb-card-title">অর্ডার করা পণ্যসমূহ</h2>
          <div class="tb-dt-scroll">
            <table class="tb-table">
              <thead><tr><th>পণ্য</th><th>দাম</th><th>পরিমাণ</th><th>মোট</th></tr></thead>
              <tbody>
                ${(order.items || []).map((it) => `<tr>
                  <td>
                    <div class="tb-row">
                      <img src="../${esc(it.image || 'assets/img/logo-icon.png')}" alt="" class="tb-dt-cell-thumb">
                      <strong>${esc(it.name)}</strong>
                    </div>
                  </td>
                  <td class="tb-num">${tk(it.price)}</td>
                  <td class="tb-num">${bn(it.qty)}</td>
                  <td class="tb-num"><strong>${tk(it.price * it.qty)}</strong></td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
          <div class="tb-form-row" style="align-items:center;border-top:1px solid var(--bd);padding-top:12px;">
            ${renderInput({ label: 'ডেলিভারি চার্জ (৳)', name: 'delivery_charge', type: 'number', value: order.delivery_charge || 0 })}
            <div>
              ${renderKeyValueList([
                ['সাবটোটাল', tk(order.subtotal)],
                ['ডেলিভারি চার্জ', tk(order.delivery_charge)],
                ['কুপন ছাড়' + (order.coupon_code ? ` (${order.coupon_code})` : ''), `−${tk(order.discount || 0)}`],
                ['সর্বমোট', `<strong style="font-size:18px;color:var(--gold);">${tk(order.total)}</strong>`],
              ])}
            </div>
          </div>
        </div>

        <div class="tb-card tb-stack">
          <h2 class="tb-card-title">অভ্যন্তরীণ অ্যাডমিন নোট</h2>
          <div class="tb-stack" style="gap:8px;">
            ${(order.notes || []).map((n) => `
              <div style="padding:10px;background:var(--surface-2);border-radius:var(--r-md);font-size:13px;">
                <div><strong>${esc(n.by)}</strong> <span class="tb-muted">· ${formatDate(n.at, true)}</span></div>
                <div>${esc(n.text)}</div>
              </div>`).join('') || '<p class="tb-muted">কোনো অভ্যন্তরীণ নোট নেই।</p>'}
          </div>
          <div class="tb-row">
            <input type="text" id="tb-ord-note-in" class="tb-input" style="flex:1;" placeholder="শুধু অ্যাডমিনদের জন্য নোট লিখুন…">
            ${renderButton({ label: 'নোট যোগ', variant: 'dark', id: 'tb-ord-note-add' })}
          </div>
        </div>
      </div>

      <div class="tb-col-4 tb-stack">
        <div class="tb-card tb-stack">
          <h3 class="tb-card-title">গ্রাহক ও ডেলিভারি তথ্য</h3>
          ${renderKeyValueList([
            ['নাম', `<a href="#/customers/${esc(order.customer_id)}" style="color:var(--g);font-weight:700;">${esc(order.customer_name)}</a>`],
            ['মোবাইল', `<span class="tb-mono">${esc(order.customer_phone)}</span>`],
            ['ডেলিভারির ধরন', esc(order.delivery?.label || '—')],
          ])}
          <div class="tb-row">
            <a href="tel:${esc(order.customer_phone)}" class="tb-btn tb-btn--outline tb-btn--sm">${ic('phone', 'tb-ic--sm')} কল</a>
            <a href="https://wa.me/88${esc(order.customer_phone)}" target="_blank" rel="noopener" class="tb-btn tb-btn--dark tb-btn--sm">${ic('whatsapp', 'tb-ic--sm')} WhatsApp</a>
          </div>
          ${renderTextarea({ label: 'শিপিং ঠিকানা', name: 'ship_addr', value: `${order.delivery?.address?.street || ''}, ${order.delivery?.address?.upazila || ''}, ${order.delivery?.address?.district || ''}`, rows: 2 })}
          ${renderSelect({
            label: 'কুরিয়ার',
            name: 'courier_id',
            value: order.delivery?.courier_id || '',
            options: [{ value: '', label: 'বাছাই করুন' }, ...couriers.map((c) => ({ value: c.id, label: c.name }))],
          })}
          ${renderInput({ label: 'ট্র্যাকিং নম্বর', name: 'tracking_no', value: order.delivery?.tracking_no || '', placeholder: 'যেমন: SF-88921' })}
          ${renderButton({ label: 'শিপিং তথ্য সংরক্ষণ', variant: 'outline', size: 'sm', id: 'tb-ord-ship-save' })}
        </div>

        <div class="tb-card tb-stack">
          <h3 class="tb-card-title">পেমেন্ট তথ্য</h3>
          ${renderKeyValueList([
            ['পদ্ধতি', esc((order.payment?.method || '').toUpperCase())],
            ['পরিমাণ', tk(order.payment?.amount || 0)],
            ['TrxID', `<span class="tb-mono">${esc(order.payment?.trx_id || '—')}</span>`],
            ['প্রেরকের নম্বর', `<span class="tb-mono">${esc(order.payment?.sender || '—')}</span>`],
            ['অবস্থা', renderStatusBadge(order.payment?.state || 'pending')],
          ])}
          ${order.payment?.state === 'pending' ? renderButton({ label: 'পেমেন্ট যাচাই করুন', variant: 'dark', icon: 'check-circle', id: 'tb-ord-pay-verify' }) : ''}
        </div>

        ${order.order_type === 'wholesale' && order.advance?.lock_until ? `
          <div class="tb-card tb-stack" style="border-color:var(--gold);">
            <h3 class="tb-card-title">পাইকারি অগ্রিম মূল্য-লক</h3>
            ${renderKeyValueList([
              ['অগ্রিম পরিশোধ', tk(order.advance.amount)],
              ['বাকি পরিমাণ', tk(order.total - order.advance.amount)],
              ['লক শেষ', formatDate(order.advance.lock_until, true)],
            ])}
          </div>
        ` : ''}

        <div class="tb-card tb-stack">
          <h3 class="tb-card-title">গ্রাহক এভাবে দেখবেন (track.html)</h3>
          <div class="tb-preview-box tb-stack" style="gap:8px;">
            <div class="tb-between"><strong>#${esc(order.id)}</strong>${renderBadge(ORDER_STATUS_META.find((s) => s.id === order.status)?.trackLabel || '', 'info')}</div>
            <div class="tb-muted" style="font-size:12px;">ট্র্যাকিং ধাপ: ${esc(ORDER_STATUS_META.find((s) => s.id === order.status)?.trackLabel || '')}</div>
            <div id="tb-ord-qr" style="display:flex;justify-content:center;padding:6px;background:#fff;border-radius:var(--r-sm);"></div>
          </div>
        </div>
      </div>
    </div>`;

  bindFormWidgets(bodyEl);

  // QR কোড প্রিভিউ (বিদ্যমান qrcode.js ব্যবহার করে)
  const qrEl = bodyEl.querySelector('#tb-ord-qr');
  if (qrEl && window.QRCode) {
    try {
      new window.QRCode(qrEl, { text: `https://www.tayyibagro.com/track.html?no=${order.id}`, width: 96, height: 96 });
    } catch (e) {}
  }

  // স্ট্যাটাস পরিবর্তন
  bodyEl.querySelector('#tb-ord-status-save')?.addEventListener('click', async () => {
    const nextStatus = bodyEl.querySelector('[name="next_status"]').value;
    const meta = ORDER_STATUS_META.find((s) => s.id === nextStatus);
    const nextTimeline = [...(order.timeline || []), { status: meta?.label || nextStatus, at: new Date().toISOString(), by: 'তানভীর আহমেদ' }];
    await api.update('orders', order.id, { status: nextStatus, status_code: meta?.code ?? 0, timeline: nextTimeline });
    showToast(`স্ট্যাটাস "${meta?.label}"-এ পরিবর্তিত হয়েছে`);
    store.emit('data_changed', 'orders');
    mountOrderDetail(root, { params });
  });

  // ডেলিভারি চার্জ ও শিপিং সংরক্ষণ
  bodyEl.querySelector('#tb-ord-ship-save')?.addEventListener('click', async () => {
    const dCharge = Number(bodyEl.querySelector('[name="delivery_charge"]').value || 0);
    const nextTotal = Number(order.subtotal || 0) + dCharge - Number(order.discount || 0);
    await api.update('orders', order.id, {
      delivery_charge: dCharge,
      total: nextTotal,
      delivery: {
        ...order.delivery,
        courier_id: Number(bodyEl.querySelector('[name="courier_id"]').value) || null,
        tracking_no: bodyEl.querySelector('[name="tracking_no"]').value.trim(),
      },
    });
    showToast('শিপিং ও ডেলিভারি চার্জ সংরক্ষিত হয়েছে');
    mountOrderDetail(root, { params });
  });

  // নোট যোগ
  bodyEl.querySelector('#tb-ord-note-add')?.addEventListener('click', async () => {
    const text = bodyEl.querySelector('#tb-ord-note-in').value.trim();
    if (!text) return;
    await api.update('orders', order.id, {
      notes: [...(order.notes || []), { by: 'তানভীর আহমেদ', at: new Date().toISOString(), text }],
    });
    showToast('নোট যোগ করা হয়েছে');
    mountOrderDetail(root, { params });
  });

  // পেমেন্ট যাচাই
  bodyEl.querySelector('#tb-ord-pay-verify')?.addEventListener('click', async () => {
    await api.update('orders', order.id, { payment: { ...order.payment, state: 'verified' } });
    showToast('পেমেন্ট যাচাই সম্পন্ন হয়েছে');
    mountOrderDetail(root, { params });
  });

  // প্রিন্ট ও PDF ইনভয়েস
  headEl.querySelector('#tb-ord-print')?.addEventListener('click', () => window.print());
  headEl.querySelector('#tb-ord-pdf')?.addEventListener('click', async () => {
    if (window.jspdf?.jsPDF) {
      const doc = new window.jspdf.jsPDF();
      doc.setFontSize(16);
      doc.text(`Tayyib Bazar Invoice #${order.id}`, 14, 20);
      doc.setFontSize(11);
      doc.text(`Customer: ${order.customer_phone} | Total: BDT ${order.total}`, 14, 32);
      doc.text(`Track: track.html?no=${order.id}`, 14, 42);
      doc.save(`invoice-${order.id}.pdf`);
      showToast('ইনভয়েস PDF ডাউনলোড হয়েছে');
    } else {
      window.print();
    }
  });

  // বাতিল (কারণ বাধ্যতামূলক)
  headEl.querySelector('#tb-ord-cancel')?.addEventListener('click', () => {
    openOverlay({
      title: `অর্ডার #${order.id} বাতিল করুন`,
      size: 'sm',
      bodyHtml: renderTextarea({ label: 'বাতিলের কারণ (বাধ্যতামূলক)', name: 'cancel_reason', required: true, placeholder: 'গ্রাহকের অনুরোধ বা স্টক সমস্যা…' }),
      footerHtml: `
        ${renderButton({ label: 'ফিরে যান', variant: 'ghost', attrs: 'data-close-overlay' })}
        ${renderButton({ label: 'অর্ডার বাতিল করুন', variant: 'danger', id: 'tb-confirm-cancel-ord' })}`,
      onMount: (ov, close) => {
        ov.querySelector('#tb-confirm-cancel-ord')?.addEventListener('click', async () => {
          const reason = ov.querySelector('[name="cancel_reason"]').value.trim();
          if (!reason) return showToast('বাতিলের কারণ লিখুন', { type: 'err' });
          await api.update('orders', order.id, {
            status: 'cancelled',
            status_code: -1,
            notes: [...(order.notes || []), { by: 'তানভীর আহমেদ', at: new Date().toISOString(), text: `বাতিল: ${reason}` }],
          });
          close();
          showToast('অর্ডারটি বাতিল করা হয়েছে', { type: 'warn' });
          mountOrderDetail(root, { params });
        });
      },
    });
  });

  // মোছার সুরক্ষা (অধ্যায় ১০.৯)
  headEl.querySelector('#tb-ord-delete')?.addEventListener('click', () => {
    openConfirmDialog({
      title: `অর্ডার #${order.id} মুছবেন?`,
      message: canDeleteDirectly
        ? 'মুছে ফেললে এই অর্ডারের তথ্য আর ফেরানো যাবে না। এটি কার্যলগে নথিভুক্ত থাকবে।'
        : 'সক্রিয় অর্ডার সরাসরি মোছার আগে আর্কাইভ করার পরামর্শ দেওয়া হচ্ছে। তবুও মুছতে চাইলে অর্ডার নম্বর টাইপ করুন।',
      typeToConfirm: order.id,
      archiveLabel: canDeleteDirectly ? '' : 'আর্কাইভ করুন',
      onArchive: async () => {
        await api.update('orders', order.id, { archived: true });
        showToast('অর্ডার আর্কাইভ করা হয়েছে');
        navigate('/orders');
      },
      onConfirm: async () => {
        await api.remove('orders', order.id);
        showToast('অর্ডার মুছে ফেলা হয়েছে', { type: 'err' });
        navigate('/orders');
      },
    });
  });
}

/* গ্রাহক তালিকা ও গ্রাহক প্রোফাইল কন্ট্রোলার (অধ্যায় ১০.১০ — মোবাইল নম্বর প্রধান শনাক্তকারী) */

import { api } from '../core/api.js';
import { navigate } from '../core/router.js';
import { esc, bn, tk, formatDate } from '../core/format.js';
import { downloadCsv } from '../core/export.js';
import { renderButton } from '../components/button.js';
import { renderAvatar, renderStatCard, renderStatusBadge, renderBadge } from '../components/card.js';
import { mountDataTable } from '../components/data-table.js';
import { renderPageHeader, renderTabs, bindTabs } from '../components/misc.js';
import { renderInput, renderToggle, bindFormWidgets } from '../components/form.js';
import { openOverlay, openConfirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export async function mountCustomersList(root) {
  let customers = await api.list('customers');

  root.querySelector('#tb-custs-head').innerHTML = renderPageHeader({
    title: 'গ্রাহক তালিকা',
    subtitle: 'বিদ্যমান সাইটে গ্রাহক মোবাইল নম্বরের মাধ্যমে চিহ্নিত হয় (প্রধান শনাক্তকারী)',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'গ্রাহক' }],
    actionsHtml: `
      ${renderButton({ label: 'CSV এক্সপোর্ট', variant: 'outline', icon: 'download', size: 'sm', id: 'tb-cust-csv-btn' })}
      ${renderButton({ label: 'নতুন গ্রাহক', variant: 'primary', icon: 'plus', size: 'sm', id: 'tb-cust-add-btn' })}
    `,
  });

  function openCustomerModal(cust = null, onSaved) {
    const c = cust || { name: '', phone: '', email: '', district: 'রংপুর', upazila: 'রংপুর সদর', is_active: true };
    openOverlay({
      title: cust ? `সম্পাদনা: ${c.name}` : 'নতুন গ্রাহক যোগ',
      bodyHtml: `<form id="tb-cust-form" class="tb-stack">
        <!-- @csrf -->
        ${renderInput({ label: 'নাম', name: 'name', value: c.name, required: true })}
        ${renderInput({ label: 'মোবাইল নম্বর (প্রধান শনাক্তকারী)', name: 'phone', value: c.phone, required: true, placeholder: '017XXXXXXXX' })}
        ${renderInput({ label: 'ইমেইল (ঐচ্ছিক)', name: 'email', type: 'email', value: c.email })}
        <div class="tb-form-row">
          ${renderInput({ label: 'জেলা', name: 'district', value: c.district })}
          ${renderInput({ label: 'উপজেলা/থানা', name: 'upazila', value: c.upazila })}
        </div>
        ${renderToggle({ label: 'অ্যাকাউন্ট সক্রিয়', name: 'is_active', checked: c.is_active !== false })}
      </form>`,
      footerHtml: `
        ${renderButton({ label: 'বাতিল', variant: 'ghost', attrs: 'data-close-overlay' })}
        ${renderButton({ label: 'সংরক্ষণ', variant: 'primary', icon: 'save', id: 'tb-cust-save' })}`,
      onMount: (ov, close) => {
        const f = ov.querySelector('#tb-cust-form');
        bindFormWidgets(f);
        ov.querySelector('#tb-cust-save')?.addEventListener('click', async () => {
          const name = f.querySelector('[name="name"]').value.trim();
          const phone = f.querySelector('[name="phone"]').value.trim();
          if (!name || !phone) return showToast('নাম ও মোবাইল নম্বর দিন', { type: 'err' });
          const payload = {
            name, phone,
            email: f.querySelector('[name="email"]').value.trim(),
            district: f.querySelector('[name="district"]').value.trim(),
            upazila: f.querySelector('[name="upazila"]').value.trim(),
            is_active: f.querySelector('[name="is_active"]').checked,
          };
          if (cust) {
            await api.update('customers', cust.id, payload);
            showToast('গ্রাহক তথ্য হালনাগাদ হয়েছে');
          } else {
            await api.create('customers', { ...payload, orders_count: 0, total_spent: 0, addresses: [], coupons_used: [], notes: '' });
            showToast('নতুন গ্রাহক যোগ হয়েছে');
          }
          close();
          if (onSaved) onSaved();
        });
      },
    });
  }

  const table = mountDataTable(root.querySelector('#tb-custs-body'), {
    searchPlaceholder: 'নাম, মোবাইল বা জেলা খুঁজুন…',
    columns: [
      {
        key: 'name',
        label: 'গ্রাহক',
        sortable: true,
        render: (r) => `<div class="tb-row" style="gap:10px;">
          ${renderAvatar({ name: r.name })}
          <a href="#/customers/${r.id}" style="font-weight:700;color:var(--g);">${esc(r.name)}</a>
        </div>`,
      },
      { key: 'phone', label: 'মোবাইল', render: (r) => `<span class="tb-mono">${esc(r.phone)}</span>` },
      { key: 'district', label: 'জেলা', sortable: true },
      { key: 'orders_count', label: 'অর্ডার', sortable: true, render: (r) => bn(r.orders_count || 0) },
      { key: 'total_spent', label: 'মোট খরচ', sortable: true, render: (r) => `<strong class="tb-num">${tk(r.total_spent || 0)}</strong>` },
      { key: 'created_at', label: 'নিবন্ধন', render: (r) => formatDate(r.created_at) },
      {
        key: 'is_active',
        label: 'সক্রিয়',
        render: (r) => `<label class="tb-toggle" style="min-height:32px;">
          <input type="checkbox" data-toggle-id="${r.id}" ${r.is_active !== false ? 'checked' : ''} aria-label="সক্রিয়">
          <span class="tb-toggle-track"></span>
        </label>`,
      },
    ],
    rows: customers,
    onToggle: async (id, checked) => {
      await api.update('customers', Number(id), { is_active: checked });
      showToast(checked ? 'গ্রাহক সক্রিয় করা হয়েছে' : 'গ্রাহক নিষ্ক্রিয় করা হয়েছে');
    },
    onRowAction: (act, id, row) => {
      if (act === 'edit') {
        openCustomerModal(row, async () => {
          customers = await api.list('customers');
          table.setRows(customers);
        });
      } else if (act === 'delete') {
        openConfirmDialog({
          title: 'গ্রাহক মুছবেন?',
          message: `"${row?.name}" মুছে ফেললে আর ফেরানো যাবে না।`,
          onConfirm: async () => {
            await api.remove('customers', Number(id));
            customers = await api.list('customers');
            table.setRows(customers);
            showToast('গ্রাহক মুছে ফেলা হয়েছে', { type: 'err' });
          },
        });
      }
    },
  });

  root.querySelector('#tb-cust-add-btn')?.addEventListener('click', () => {
    openCustomerModal(null, async () => {
      customers = await api.list('customers');
      table.setRows(customers);
    });
  });

  root.querySelector('#tb-cust-csv-btn')?.addEventListener('click', () => {
    downloadCsv(
      'tayyib-customers.csv',
      ['নাম', 'মোবাইল', 'জেলা', 'অর্ডার সংখ্যা', 'মোট খরচ'],
      customers.map((c) => [c.name, c.phone, c.district, c.orders_count, c.total_spent])
    );
    showToast('গ্রাহক তালিকা CSV ডাউনলোড হয়েছে');
  });
}

export async function mountCustomerDetail(root, { params = {} } = {}) {
  const [customers, allOrders] = await Promise.all([api.list('customers'), api.list('orders')]);
  const customer = customers.find((c) => String(c.id) === String(params.id));
  if (!customer) {
    root.innerHTML = `<div class="tb-page"><div class="tb-card"><h2>গ্রাহক পাওয়া যায়নি</h2><a href="#/customers" class="tb-btn tb-btn--outline">ফিরে যান</a></div></div>`;
    return;
  }

  const custOrders = allOrders.filter((o) => String(o.customer_id) === String(customer.id) || o.customer_phone === customer.phone);
  let activeTab = 'orders';

  root.querySelector('#tb-cdetail-head').innerHTML = renderPageHeader({
    title: customer.name,
    subtitle: `মোবাইল: ${customer.phone} · জেলা: ${customer.district}`,
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'গ্রাহক', href: '#/customers' }, { label: customer.name }],
  });

  const bodyEl = root.querySelector('#tb-cdetail-body');

  function render() {
    const avgOrder = custOrders.length ? Math.round(customer.total_spent / custOrders.length) : 0;
    const lastOrder = custOrders[0]?.created_at ? formatDate(custOrders[0].created_at) : '—';

    bodyEl.innerHTML = `
      <div class="tb-stat-grid">
        ${renderStatCard({ label: 'মোট অর্ডার', value: bn(customer.orders_count || custOrders.length), icon: 'clipboard-list', tone: 'info' })}
        ${renderStatCard({ label: 'মোট খরচ', value: tk(customer.total_spent || 0), icon: 'credit-card', tone: 'ok' })}
        ${renderStatCard({ label: 'গড় অর্ডার মূল্য', value: tk(avgOrder), icon: 'trending-up', tone: 'gold' })}
        ${renderStatCard({ label: 'শেষ অর্ডার', value: lastOrder, icon: 'clock', tone: 'ok' })}
      </div>

      <div id="tb-cd-tabs"></div>

      <div class="tb-card">
        ${activeTab === 'orders' ? `
          <div class="tb-dt-scroll">
            <table class="tb-table">
              <thead><tr><th>অর্ডার নং</th><th>তারিখ</th><th>মোট</th><th>স্ট্যাটাস</th></tr></thead>
              <tbody>
                ${custOrders.map((o) => `<tr>
                  <td><a href="#/orders/${esc(o.id)}" class="tb-mono" style="color:var(--g);font-weight:700;">#${esc(o.id)}</a></td>
                  <td>${formatDate(o.created_at, true)}</td>
                  <td class="tb-num"><strong>${tk(o.total)}</strong></td>
                  <td>${renderStatusBadge(o.status)}</td>
                </tr>`).join('') || '<tr><td colspan="4" class="tb-muted">কোনো অর্ডার নেই</td></tr>'}
              </tbody>
            </table>
          </div>
        ` : activeTab === 'addresses' ? `
          <div class="tb-stack">
            <div class="tb-between">
              <strong>সংরক্ষিত ঠিকানা</strong>
              ${renderButton({ label: 'ঠিকানা যোগ', variant: 'outline', size: 'sm', icon: 'plus', id: 'tb-cd-add-addr' })}
            </div>
            <div class="tb-grid-2">
              ${(customer.addresses || []).map((a) => `
                <div class="tb-card tb-card--compact">
                  <div class="tb-between">
                    <strong>${esc(a.label)}</strong>
                    ${a.is_default ? renderBadge('ডিফল্ট', 'ok') : ''}
                  </div>
                  <p class="tb-muted" style="font-size:13px;margin-top:6px;">${esc(a.street)}, ${esc(a.upazila)}, ${esc(a.district)}</p>
                </div>`).join('')}
            </div>
          </div>
        ` : activeTab === 'coupons' ? `
          <div class="tb-row">
            ${(customer.coupons_used || []).map((cp) => renderBadge(cp, 'warn')).join('') || '<span class="tb-muted">কোনো কুপন ব্যবহার করেননি।</span>'}
          </div>
        ` : `
          <div class="tb-stack">
            <textarea id="tb-cd-note" class="tb-textarea" placeholder="গ্রাহক সম্পর্কে অ্যাডমিন নোট…">${esc(customer.notes || '')}</textarea>
            <div>${renderButton({ label: 'নোট সংরক্ষণ', variant: 'primary', size: 'sm', id: 'tb-cd-save-note' })}</div>
          </div>
        `}
      </div>`;

    const tabsEl = bodyEl.querySelector('#tb-cd-tabs');
    tabsEl.innerHTML = renderTabs({
      activeId: activeTab,
      tabs: [
        { id: 'orders', label: 'অর্ডার ইতিহাস', count: custOrders.length },
        { id: 'addresses', label: 'ঠিকানা', count: (customer.addresses || []).length },
        { id: 'coupons', label: 'কুপন ব্যবহার', count: (customer.coupons_used || []).length },
        { id: 'notes', label: 'নোট' },
      ],
    });
    bindTabs(tabsEl, (id) => { activeTab = id; render(); });

    bodyEl.querySelector('#tb-cd-save-note')?.addEventListener('click', async () => {
      const notes = bodyEl.querySelector('#tb-cd-note').value;
      await api.update('customers', customer.id, { notes });
      customer.notes = notes;
      showToast('গ্রাহক নোট সংরক্ষিত হয়েছে');
    });

    bodyEl.querySelector('#tb-cd-add-addr')?.addEventListener('click', () => {
      openOverlay({
        title: 'নতুন ঠিকানা যোগ করুন',
        size: 'sm',
        bodyHtml: `<div class="tb-stack">
          ${renderInput({ label: 'লেবেল (বাসা/অফিস)', name: 'addr_label', value: 'অফিস' })}
          ${renderInput({ label: 'রাস্তা/বাড়ি', name: 'addr_street', required: true })}
          ${renderInput({ label: 'জেলা', name: 'addr_dist', value: 'রংপুর' })}
          ${renderInput({ label: 'উপজেলা', name: 'addr_upz', value: 'রংপুর সদর' })}
        </div>`,
        footerHtml: renderButton({ label: 'যোগ করুন', variant: 'primary', id: 'tb-cd-addr-save' }),
        onMount: (ov, close) => {
          ov.querySelector('#tb-cd-addr-save')?.addEventListener('click', async () => {
            const nextAddrs = [
              ...(customer.addresses || []),
              {
                id: Date.now(),
                label: ov.querySelector('[name="addr_label"]').value || 'ঠিকানা',
                street: ov.querySelector('[name="addr_street"]').value,
                district: ov.querySelector('[name="addr_dist"]').value,
                upazila: ov.querySelector('[name="addr_upz"]').value,
                is_default: false,
              },
            ];
            await api.update('customers', customer.id, { addresses: nextAddrs });
            customer.addresses = nextAddrs;
            close();
            showToast('ঠিকানা যোগ হয়েছে');
            render();
          });
        },
      });
    });
  }

  render();
}

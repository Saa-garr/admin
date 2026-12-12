/* শিপিং ও ডেলিভারি কন্ট্রোলার (অধ্যায় ১০.১২) */

import { api } from '../core/api.js';
import { ic } from '../core/icons.js';
import { esc, bn, tk } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderBadge, renderStatusBadge } from '../components/card.js';
import { renderPageHeader, renderTabs, bindTabs } from '../components/misc.js';
import { renderInput, renderToggle, bindFormWidgets } from '../components/form.js';
import { openOverlay } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export async function mountShipping(root) {
  let [shipping, stores] = await Promise.all([api.list('shipping'), api.list('stores')]);
  let activeTab = 'areas';

  root.querySelector('#tb-ship-head').innerHTML = renderPageHeader({
    title: 'শিপিং ও ডেলিভারি',
    subtitle: 'সাধারণ ও পাইকারি ডেলিভারি চার্জ, কুরিয়ার ও পিকআপ পয়েন্ট',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'শিপিং ও ডেলিভারি' }],
  });

  const bodyEl = root.querySelector('#tb-ship-body');

  function render() {
    const areas = shipping.areas || [];
    const methods = shipping.methods || [];
    const couriers = shipping.couriers || [];
    const fd = shipping.free_delivery || {};
    const pickupStores = stores.filter((s) => s.is_pickup);

    bodyEl.innerHTML = `
      <div id="tb-ship-tabs"></div>

      ${activeTab === 'areas' ? `
        <div class="tb-stack">
          <div class="tb-card tb-stack">
            <h3 class="tb-card-title">ফ্রি ডেলিভারি শর্ত</h3>
            <div class="tb-form-row" style="align-items:center;">
              ${renderToggle({ label: 'শর্তসাপেক্ষ ফ্রি ডেলিভারি চালু করুন', name: 'fd_on', checked: fd.enabled })}
              ${renderInput({ label: 'ন্যূনতম অর্ডার (৳)', name: 'fd_min', type: 'number', value: fd.min_order || 3000 })}
            </div>
            <div>${renderButton({ label: 'শর্ত সংরক্ষণ', variant: 'primary', size: 'sm', id: 'tb-fd-save' })}</div>
          </div>

          <div class="tb-card tb-stack">
            <div class="tb-between">
              <h3 class="tb-card-title">এলাকাভিত্তিক ডেলিভারি চার্জ (বিভাগ → জেলা → উপজেলা)</h3>
              <span class="tb-muted" style="font-size:12px;">রংপুর শহর ৳২০ · সমগ্র বাংলাদেশ ৳১৫০</span>
            </div>
            <div class="tb-dt-scroll">
              <table class="tb-table">
                <thead><tr><th>বিভাগ</th><th>জেলা</th><th>উপজেলা / এলাকা</th><th>গ্রুপ</th><th>চার্জ (৳)</th></tr></thead>
                <tbody>
                  ${areas.map((a) => `<tr>
                    <td>${esc(a.division)}</td>
                    <td><strong>${esc(a.district)}</strong></td>
                    <td>${esc(a.upazila)}</td>
                    <td>${renderBadge(a.group, 'info')}</td>
                    <td><input type="number" class="tb-input tb-num" data-area-charge="${esc(a.id)}" value="${a.charge}" style="width:100px;min-height:36px;"></td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ` : activeTab === 'methods' ? `
        <div class="tb-stack">
          <div class="tb-card tb-stack">
            <h3 class="tb-card-title">সাধারণ পণ্যের ডেলিভারি পদ্ধতি (DELIVERY)</h3>
            <div class="tb-dt-scroll">
              <table class="tb-table">
                <thead><tr><th>নাম</th><th>বিবরণ</th><th>আনুমানিক সময়</th><th>চার্জ</th><th>সক্রিয়</th></tr></thead>
                <tbody>
                  ${methods.filter((m) => !m.wholesale).map((m) => `<tr>
                    <td><strong>${esc(m.name)}</strong></td>
                    <td>${esc(m.description)}</td>
                    <td>${esc(m.eta)}</td>
                    <td class="tb-num">${m.charge === null ? 'ফোনে নিশ্চিত' : tk(m.charge)}</td>
                    <td><label class="tb-toggle" style="min-height:32px;"><input type="checkbox" data-method-tog="${esc(m.id)}" ${m.is_active ? 'checked' : ''}><span class="tb-toggle-track"></span></label></td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
          <div class="tb-card tb-stack">
            <h3 class="tb-card-title">পাইকারি পণ্যের ডেলিভারি পদ্ধতি (WS_DELIVERY)</h3>
            <div class="tb-dt-scroll">
              <table class="tb-table">
                <thead><tr><th>নাম</th><th>বিবরণ</th><th>আনুমানিক সময়</th><th>চার্জ</th><th>সক্রিয়</th></tr></thead>
                <tbody>
                  ${methods.filter((m) => m.wholesale).map((m) => `<tr>
                    <td><strong>${esc(m.name)}</strong></td>
                    <td>${esc(m.description)}</td>
                    <td>${esc(m.eta)}</td>
                    <td class="tb-num">${m.charge === null ? 'ফোনে নিশ্চিত' : tk(m.charge)}</td>
                    <td><label class="tb-toggle" style="min-height:32px;"><input type="checkbox" data-method-tog="${esc(m.id)}" ${m.is_active ? 'checked' : ''}><span class="tb-toggle-track"></span></label></td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ` : activeTab === 'couriers' ? `
        <div class="tb-card tb-stack">
          <div class="tb-between">
            <h3 class="tb-card-title">কুরিয়ার সার্ভিসসমূহ</h3>
            ${renderButton({ label: 'কুরিয়ার যোগ', variant: 'primary', size: 'sm', icon: 'plus', id: 'tb-courier-add' })}
          </div>
          <div class="tb-dt-scroll">
            <table class="tb-table">
              <thead><tr><th>কুরিয়ার</th><th>ফোন</th><th>ট্র্যাকিং URL টেমপ্লেট</th><th>সক্রিয়</th></tr></thead>
              <tbody>
                ${couriers.map((c) => `<tr>
                  <td><strong>${esc(c.name)}</strong></td>
                  <td class="tb-mono">${esc(c.phone)}</td>
                  <td class="tb-mono" style="font-size:12px;">${esc(c.tracking_url)}</td>
                  <td><label class="tb-toggle" style="min-height:32px;"><input type="checkbox" data-courier-tog="${c.id}" ${c.is_active ? 'checked' : ''}><span class="tb-toggle-track"></span></label></td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="tb-card tb-stack">
          <div class="tb-between">
            <h3 class="tb-card-title">পিকআপ পয়েন্ট (স্টোর/খামার থেকে পরিচালিত)</h3>
            <a href="#/stores" class="tb-btn tb-btn--outline tb-btn--sm">স্টোর ম্যানেজারে সম্পাদনা করুন ${ic('arrow-right', 'tb-ic--sm')}</a>
          </div>
          <div class="tb-grid-2">
            ${pickupStores.map((st) => `
              <div class="tb-card tb-card--compact">
                <div class="tb-between">
                  <strong>${esc(st.name)}</strong>
                  ${renderStatusBadge(st.is_active ? 'active' : 'inactive')}
                </div>
                <div class="tb-muted" style="font-size:13px;margin-top:6px;">${esc(st.address)}</div>
                <div class="tb-muted" style="font-size:12px;">সময়: ${esc(st.hours)} · ফোন: ${esc(st.phone)}</div>
              </div>`).join('')}
          </div>
        </div>
      `}`;

    const tabsEl = bodyEl.querySelector('#tb-ship-tabs');
    tabsEl.innerHTML = renderTabs({
      activeId: activeTab,
      tabs: [
        { id: 'areas', label: 'চার্জ ও এলাকা' },
        { id: 'methods', label: 'ডেলিভারি পদ্ধতি', count: methods.length },
        { id: 'couriers', label: 'কুরিয়ার', count: couriers.length },
        { id: 'pickup', label: 'পিকআপ পয়েন্ট', count: pickupStores.length },
      ],
    });
    bindTabs(tabsEl, (id) => { activeTab = id; render(); });
    bindFormWidgets(bodyEl);
  }

  bodyEl.addEventListener('click', async (e) => {
    if (e.target.closest('#tb-fd-save')) {
      shipping = {
        ...shipping,
        free_delivery: {
          ...shipping.free_delivery,
          enabled: bodyEl.querySelector('[name="fd_on"]').checked,
          min_order: Number(bodyEl.querySelector('[name="fd_min"]').value || 0),
        },
      };
      await api.replaceAll('shipping', shipping);
      showToast('ফ্রি ডেলিভারি শর্ত সংরক্ষিত হয়েছে');
      return;
    }

    if (e.target.closest('#tb-courier-add')) {
      openOverlay({
        title: 'নতুন কুরিয়ার যোগ',
        size: 'sm',
        bodyHtml: `<div class="tb-stack">
          ${renderInput({ label: 'নাম', name: 'c_name', required: true })}
          ${renderInput({ label: 'ফোন', name: 'c_phone' })}
          ${renderInput({ label: 'ট্র্যাকিং URL ({tracking} সহ)', name: 'c_url', placeholder: 'https://courier.com/track/{tracking}' })}
        </div>`,
        footerHtml: renderButton({ label: 'যোগ করুন', variant: 'primary', id: 'tb-c-save' }),
        onMount: (ov, close) => {
          ov.querySelector('#tb-c-save')?.addEventListener('click', async () => {
            const name = ov.querySelector('[name="c_name"]').value.trim();
            if (!name) return;
            shipping = {
              ...shipping,
              couriers: [
                ...(shipping.couriers || []),
                {
                  id: Date.now(),
                  name,
                  phone: ov.querySelector('[name="c_phone"]').value,
                  tracking_url: ov.querySelector('[name="c_url"]').value,
                  is_active: true,
                },
              ],
            };
            await api.replaceAll('shipping', shipping);
            close();
            showToast('কুরিয়ার যোগ হয়েছে');
            render();
          });
        },
      });
    }
  });

  bodyEl.addEventListener('change', async (e) => {
    const ch = e.target.closest('[data-area-charge]');
    if (ch) {
      shipping = {
        ...shipping,
        areas: shipping.areas.map((a) => (a.id === ch.dataset.areaCharge ? { ...a, charge: Number(ch.value || 0) } : a)),
      };
      await api.replaceAll('shipping', shipping);
      showToast('এলাকার চার্জ হালনাগাদ হয়েছে');
      return;
    }
    const mt = e.target.closest('[data-method-tog]');
    if (mt) {
      shipping = {
        ...shipping,
        methods: shipping.methods.map((m) => (m.id === mt.dataset.methodTog ? { ...m, is_active: mt.checked } : m)),
      };
      await api.replaceAll('shipping', shipping);
      showToast('ডেলিভারি পদ্ধতি হালনাগাদ হয়েছে');
      return;
    }
    const ct = e.target.closest('[data-courier-tog]');
    if (ct) {
      shipping = {
        ...shipping,
        couriers: shipping.couriers.map((c) => (c.id === Number(ct.dataset.courierTog) ? { ...c, is_active: ct.checked } : c)),
      };
      await api.replaceAll('shipping', shipping);
      showToast('কুরিয়ার অবস্থা হালনাগাদ হয়েছে');
    }
  });

  render();
}

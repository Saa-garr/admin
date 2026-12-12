/* স্টোর ও ব্রাঞ্চ ম্যানেজার (অধ্যায় ১০.২০ — শোরুম, খামার, অফিস ও পিকআপ পয়েন্ট) */

import { api } from '../core/api.js';
import { ic } from '../core/icons.js';
import { esc } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderStatusBadge, renderBadge } from '../components/card.js';
import { renderPageHeader } from '../components/misc.js';
import { renderInput, renderSelect, renderToggle, bindFormWidgets } from '../components/form.js';
import { renderImageUploader, bindUploaders } from '../components/uploader.js';
import { openOverlay, openConfirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';

const TYPE_LABELS = { showroom: 'শোরুম', farm: 'খামার', office: 'অফিস', warehouse: 'গুদাম' };

export async function mountStores(root) {
  let stores = await api.list('stores');

  root.querySelector('#tb-stores-head').innerHTML = renderPageHeader({
    title: 'স্টোর ও ব্রাঞ্চ (LOCS)',
    subtitle: 'শোরুম ও খামার তালিকা — এটি শিপিং পিকআপ পয়েন্ট ও চেকআউট চালায়',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'স্টোর / ব্রাঞ্চ' }],
    actionsHtml: renderButton({ label: 'নতুন স্টোর/ব্রাঞ্চ', variant: 'primary', icon: 'plus', id: 'tb-store-add' }),
  });

  const bodyEl = root.querySelector('#tb-stores-body');

  function openStoreModal(storeItem = null) {
    const s = storeItem || {
      id: '', name: '', type: 'showroom', address: '', district: 'রংপুর', upazila: 'রংপুর সদর',
      phone: '01518955440', whatsapp: '8801518955440', hours: 'সকাল ৯টা – রাত ৯টা',
      map_url: '', image: '', is_pickup: true, is_active: true,
    };

    openOverlay({
      title: storeItem ? `সম্পাদনা: ${s.name}` : 'নতুন স্টোর / ব্রাঞ্চ যোগ',
      mode: 'drawer',
      bodyHtml: `<form id="tb-store-form" class="tb-stack">
        <!-- @csrf -->
        <div class="tb-form-row">
          ${renderInput({ label: 'নাম', name: 'name', value: s.name, required: true })}
          ${renderSelect({
            label: 'ধরন',
            name: 'type',
            value: s.type,
            options: Object.entries(TYPE_LABELS).map(([k, v]) => ({ value: k, label: v })),
          })}
        </div>
        ${renderInput({ label: 'ঠিকানা', name: 'address', value: s.address, required: true })}
        <div class="tb-form-row">
          ${renderInput({ label: 'জেলা', name: 'district', value: s.district })}
          ${renderInput({ label: 'উপজেলা/থানা', name: 'upazila', value: s.upazila })}
        </div>
        <div class="tb-form-row">
          ${renderInput({ label: 'ফোন', name: 'phone', value: s.phone })}
          ${renderInput({ label: 'WhatsApp', name: 'whatsapp', value: s.whatsapp })}
        </div>
        <div class="tb-form-row">
          ${renderInput({ label: 'খোলার সময়', name: 'hours', value: s.hours })}
          ${renderInput({ label: 'গুগল ম্যাপ লিংক', name: 'map_url', value: s.map_url })}
        </div>
        ${renderImageUploader({ label: 'ছবি', name: 'image', value: s.image })}
        ${renderToggle({ label: 'পিকআপ পয়েন্ট হিসেবে ব্যবহারযোগ্য', name: 'is_pickup', checked: s.is_pickup })}
        ${renderToggle({ label: 'সক্রিয়', name: 'is_active', checked: s.is_active })}
      </form>`,
      footerHtml: `
        ${renderButton({ label: 'বাতিল', variant: 'ghost', attrs: 'data-close-overlay' })}
        ${renderButton({ label: 'সংরক্ষণ', variant: 'primary', icon: 'save', id: 'tb-store-save' })}`,
      onMount: (ov, close) => {
        const f = ov.querySelector('#tb-store-form');
        bindFormWidgets(f);
        bindUploaders(f);
        ov.querySelector('#tb-store-save')?.addEventListener('click', async () => {
          const name = f.querySelector('[name="name"]').value.trim();
          if (!name) return showToast('স্টোরের নাম লিখুন', { type: 'err' });
          const payload = {
            name,
            type: f.querySelector('[name="type"]').value,
            address: f.querySelector('[name="address"]').value,
            district: f.querySelector('[name="district"]').value,
            upazila: f.querySelector('[name="upazila"]').value,
            phone: f.querySelector('[name="phone"]').value,
            whatsapp: f.querySelector('[name="whatsapp"]').value,
            hours: f.querySelector('[name="hours"]').value,
            map_url: f.querySelector('[name="map_url"]').value,
            image: f.querySelector('[name="image"]').value,
            is_pickup: f.querySelector('[name="is_pickup"]').checked,
            is_active: f.querySelector('[name="is_active"]').checked,
          };
          if (storeItem) {
            await api.update('stores', storeItem.id, payload);
            showToast('স্টোর তথ্য হালনাগাদ হয়েছে');
          } else {
            await api.create('stores', { id: 'store_' + Date.now(), ...payload });
            showToast('নতুন স্টোর যোগ করা হয়েছে');
          }
          stores = await api.list('stores');
          close();
          render();
        });
      },
    });
  }

  function render() {
    bodyEl.innerHTML = `
      <div class="tb-card tb-card--compact" style="background:var(--info-bg);border-color:var(--info);font-size:13px;">
        ${ic('info', 'tb-ic--sm')} <strong>সংযোগ নোট:</strong> এই তালিকাটিই শিপিংয়ের পিকআপ পয়েন্ট ও চেকআউটের শোরুম/খামার বাছাই চালায়। পুরোনো অর্ডার সুরক্ষায় মুছার বদলে "নিষ্ক্রিয়" করার পরামর্শ দেওয়া হয়।
      </div>

      <div class="tb-grid-2">
        ${stores.map((s) => `
          <article class="tb-card tb-stack" style="gap:12px;">
            <div class="tb-between">
              <div class="tb-row">
                <img src="../${esc(s.image || 'assets/img/logo.jpg')}" alt="" class="tb-dt-cell-thumb">
                <div>
                  <h3 style="font-size:16.5px;">${esc(s.name)}</h3>
                  <div class="tb-row" style="gap:6px;margin-top:2px;">
                    ${renderBadge(TYPE_LABELS[s.type] || s.type, 'info')}
                    ${s.is_pickup ? renderBadge('পিকআপ পয়েন্ট', 'ok') : ''}
                  </div>
                </div>
              </div>
              <label class="tb-toggle" style="min-height:32px;">
                <input type="checkbox" data-store-tog="${esc(s.id)}" ${s.is_active ? 'checked' : ''} aria-label="সক্রিয়">
                <span class="tb-toggle-track"></span>
              </label>
            </div>
            <div class="tb-muted" style="font-size:13px;">
              <div>${ic('map-pin', 'tb-ic--sm')} ${esc(s.address)} (${esc(s.upazila)}, ${esc(s.district)})</div>
              <div>${ic('phone', 'tb-ic--sm')} ${esc(s.phone)} · ${ic('clock', 'tb-ic--sm')} ${esc(s.hours)}</div>
            </div>
            <div class="tb-between" style="border-top:1px solid var(--bd);padding-top:10px;">
              ${s.map_url ? `<a href="${esc(s.map_url)}" target="_blank" rel="noopener" class="tb-btn tb-btn--outline tb-btn--sm">ম্যাপ দেখুন</a>` : '<span></span>'}
              <div class="tb-row" style="gap:4px;">
                <button type="button" class="tb-btn-ic" data-store-edit="${esc(s.id)}" aria-label="সম্পাদনা">${ic('pencil', 'tb-ic--sm')}</button>
                <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-store-del="${esc(s.id)}" aria-label="মুছুন">${ic('trash-2', 'tb-ic--sm')}</button>
              </div>
            </div>
          </article>`).join('')}
      </div>`;
  }

  root.querySelector('#tb-store-add')?.addEventListener('click', () => openStoreModal(null));

  bodyEl.addEventListener('click', (e) => {
    const ed = e.target.closest('[data-store-edit]');
    if (ed) {
      const s = stores.find((x) => String(x.id) === String(ed.dataset.storeEdit));
      if (s) openStoreModal(s);
      return;
    }
    const del = e.target.closest('[data-store-del]');
    if (del) {
      const id = del.dataset.storeDel;
      openConfirmDialog({
        title: 'স্টোর মুছবেন নাকি নিষ্ক্রিয় করবেন?',
        message: 'পুরোনো অর্ডারের ঠিকানা ঠিক রাখতে মুছার বদলে নিষ্ক্রিয় করাই নিরাপদ।',
        archiveLabel: 'নিষ্ক্রিয় করুন',
        onArchive: async () => {
          await api.update('stores', id, { is_active: false });
          stores = await api.list('stores');
          showToast('স্টোর নিষ্ক্রিয় করা হয়েছে');
          render();
        },
        onConfirm: async () => {
          await api.remove('stores', id);
          stores = await api.list('stores');
          showToast('স্টোর মুছে ফেলা হয়েছে', { type: 'err' });
          render();
        },
      });
    }
  });

  bodyEl.addEventListener('change', async (e) => {
    const tog = e.target.closest('[data-store-tog]');
    if (tog) {
      await api.update('stores', tog.dataset.storeTog, { is_active: tog.checked });
      stores = await api.list('stores');
      showToast(tog.checked ? 'স্টোর সক্রিয় হয়েছে' : 'স্টোর নিষ্ক্রিয় হয়েছে');
    }
  });

  render();
}

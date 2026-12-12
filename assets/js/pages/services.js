/* সার্ভিস ম্যানেজমেন্ট (অধ্যায় ১০.৪ — তাইয়্যিব টেক) */

import { api } from '../core/api.js';
import { ic } from '../core/icons.js';
import { esc, tk, bn, formatDate } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderStatusBadge } from '../components/card.js';
import { renderPageHeader, renderTabs, bindTabs } from '../components/misc.js';
import { renderInput, renderTextarea, renderSelect, renderToggle, bindFormWidgets } from '../components/form.js';
import { renderImageUploader, bindUploaders } from '../components/uploader.js';
import { openOverlay, openConfirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export async function mountServices(root) {
  let data = await api.list('services');
  if (Array.isArray(data)) data = { services: [], inquiries: [] };
  let activeTab = 'list';

  root.querySelector('#tb-services-head').innerHTML = renderPageHeader({
    title: 'সার্ভিস ম্যানেজমেন্ট (তাইয়্যিব টেক)',
    subtitle: 'ডিজিটাল সার্ভিস কার্ড, মূল্য ও গ্রাহক ইনকোয়ারি পরিচালনা',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'সার্ভিস' }],
    actionsHtml: renderButton({ label: 'নতুন সার্ভিস যোগ', variant: 'primary', icon: 'plus', id: 'tb-srv-add-btn' }),
  });

  const bodyEl = root.querySelector('#tb-services-body');

  function openServiceDrawer(srv = null) {
    const isEdit = Boolean(srv);
    const s = srv || { name: '', description: '', image: '', features: [], price_type: 'negotiable', price: 0, whatsapp: '8801518955440', order: (data.services?.length || 0) + 1, is_active: true };
    openOverlay({
      title: isEdit ? `সম্পাদনা: ${s.name}` : 'নতুন সার্ভিস',
      mode: 'drawer',
      bodyHtml: `<form id="tb-srv-form" class="tb-stack">
        <!-- @csrf -->
        ${renderInput({ label: 'সার্ভিসের নাম', name: 'name', value: s.name, required: true })}
        ${renderTextarea({ label: 'বিবরণ', name: 'description', value: s.description })}
        ${renderTextarea({ label: 'বৈশিষ্ট্য তালিকা (প্রতি লাইনে একটি)', name: 'features', value: (s.features || []).join('\n') })}
        <div class="tb-form-row">
          ${renderSelect({ label: 'দামের ধরন', name: 'price_type', value: s.price_type, options: [{ value: 'negotiable', label: 'আলোচনা সাপেক্ষ' }, { value: 'fixed', label: 'নির্দিষ্ট মূল্য' }] })}
          ${renderInput({ label: 'মূল্য (৳)', name: 'price', type: 'number', value: s.price || 0 })}
        </div>
        <div class="tb-form-row">
          ${renderInput({ label: 'WhatsApp নম্বর', name: 'whatsapp', value: s.whatsapp || '8801518955440' })}
          ${renderInput({ label: 'ক্রম', name: 'order', type: 'number', value: s.order || 1 })}
        </div>
        ${renderImageUploader({ label: 'সার্ভিস ছবি', name: 'image', value: s.image })}
        ${renderToggle({ label: 'সক্রিয়', name: 'is_active', checked: s.is_active })}
      </form>`,
      footerHtml: `
        ${renderButton({ label: 'বাতিল', variant: 'ghost', attrs: 'data-close-overlay' })}
        ${renderButton({ label: 'সংরক্ষণ', variant: 'primary', icon: 'save', id: 'tb-srv-save' })}`,
      onMount: (ov, close) => {
        const f = ov.querySelector('#tb-srv-form');
        bindFormWidgets(f);
        bindUploaders(f);
        ov.querySelector('#tb-srv-save')?.addEventListener('click', async () => {
          const name = f.querySelector('[name="name"]').value.trim();
          if (!name) return showToast('সার্ভিসের নাম লিখুন', { type: 'err' });
          const nextItem = {
            id: s.id || Date.now(),
            name,
            description: f.querySelector('[name="description"]').value,
            features: f.querySelector('[name="features"]').value.split('\n').map((x) => x.trim()).filter(Boolean),
            price_type: f.querySelector('[name="price_type"]').value,
            price: Number(f.querySelector('[name="price"]').value || 0),
            whatsapp: f.querySelector('[name="whatsapp"]').value,
            order: Number(f.querySelector('[name="order"]').value || 1),
            image: f.querySelector('[name="image"]').value,
            is_active: f.querySelector('[name="is_active"]').checked,
          };
          const list = [...(data.services || [])];
          if (isEdit) {
            const idx = list.findIndex((x) => x.id === s.id);
            if (idx >= 0) list[idx] = nextItem;
          } else {
            list.push(nextItem);
          }
          data = { ...data, services: list };
          await api.replaceAll('services', data);
          close();
          showToast('সার্ভিস সংরক্ষিত হয়েছে');
          render();
        });
      },
    });
  }

  function render() {
    const services = [...(data.services || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
    const inquiries = data.inquiries || [];

    bodyEl.innerHTML = `
      <div id="tb-srv-tabs"></div>
      ${activeTab === 'list' ? `
        <div class="tb-grid-3">
          ${services.map((s) => `
            <article class="tb-card tb-stack" style="gap:12px;">
              <div class="tb-between">
                <img src="../${esc(s.image || 'assets/img/logo-icon.png')}" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:var(--r-md);border:1px solid var(--bd);">
                <label class="tb-toggle" style="min-height:32px;">
                  <input type="checkbox" data-srv-toggle="${s.id}" ${s.is_active ? 'checked' : ''} aria-label="সক্রিয়">
                  <span class="tb-toggle-track"></span>
                </label>
              </div>
              <div>
                <h3 style="font-size:17px;">${esc(s.name)}</h3>
                <p class="tb-muted" style="font-size:13px;">${esc(s.description)}</p>
              </div>
              <ul class="tb-stack" style="gap:4px;font-size:12.5px;">
                ${(s.features || []).slice(0, 4).map((ft) => `<li>• ${esc(ft)}</li>`).join('')}
              </ul>
              <div class="tb-between" style="margin-top:auto;padding-top:10px;border-top:1px solid var(--bd);">
                <strong>${s.price_type === 'fixed' ? tk(s.price) : 'আলোচনা সাপেক্ষ'}</strong>
                <div class="tb-row" style="gap:4px;">
                  <a href="https://wa.me/${esc(s.whatsapp)}" target="_blank" rel="noopener" class="tb-btn-ic" aria-label="WhatsApp">${ic('whatsapp', 'tb-ic--sm')}</a>
                  <button type="button" class="tb-btn-ic" data-srv-edit="${s.id}" aria-label="সম্পাদনা">${ic('pencil', 'tb-ic--sm')}</button>
                  <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-srv-del="${s.id}" aria-label="মুছুন">${ic('trash-2', 'tb-ic--sm')}</button>
                </div>
              </div>
            </article>`).join('')}
        </div>
      ` : `
        <div class="tb-card">
          <div class="tb-dt-scroll">
            <table class="tb-table">
              <thead><tr><th>তারিখ</th><th>গ্রাহক</th><th>ফোন</th><th>সার্ভিস</th><th>বিবরণ</th><th>অবস্থা</th></tr></thead>
              <tbody>
                ${inquiries.map((inq) => `<tr>
                  <td>${formatDate(inq.created_at, true)}</td>
                  <td><strong>${esc(inq.customer_name)}</strong></td>
                  <td>${esc(inq.phone)}</td>
                  <td>${esc(inq.service_name)}</td>
                  <td>${esc(inq.note)}</td>
                  <td>
                    <select class="tb-select" data-inq-status="${inq.id}" style="min-height:36px;width:auto;">
                      <option value="new" ${inq.status === 'new' ? 'selected' : ''}>নতুন</option>
                      <option value="in_progress" ${inq.status === 'in_progress' ? 'selected' : ''}>প্রক্রিয়াধীন</option>
                      <option value="done" ${inq.status === 'done' ? 'selected' : ''}>সম্পন্ন</option>
                    </select>
                  </td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `}`;

    const tabsEl = bodyEl.querySelector('#tb-srv-tabs');
    tabsEl.innerHTML = renderTabs({
      activeId: activeTab,
      tabs: [
        { id: 'list', label: 'সার্ভিস তালিকা', count: services.length },
        { id: 'inquiries', label: 'গ্রাহক অনুরোধ / ইনকোয়ারি', count: inquiries.length },
      ],
    });
    bindTabs(tabsEl, (id) => { activeTab = id; render(); });
  }

  root.querySelector('#tb-srv-add-btn')?.addEventListener('click', () => openServiceDrawer(null));

  bodyEl.addEventListener('click', (e) => {
    const edit = e.target.closest('[data-srv-edit]');
    if (edit) {
      const s = data.services.find((x) => x.id === Number(edit.dataset.srvEdit));
      if (s) openServiceDrawer(s);
      return;
    }
    const del = e.target.closest('[data-srv-del]');
    if (del) {
      const id = Number(del.dataset.srvDel);
      openConfirmDialog({
        title: 'সার্ভিস মুছবেন?',
        message: 'এই সার্ভিসটি মুছে ফেললে আর ফেরানো যাবে না।',
        onConfirm: async () => {
          data = { ...data, services: data.services.filter((x) => x.id !== id) };
          await api.replaceAll('services', data);
          showToast('সার্ভিস মুছে ফেলা হয়েছে', { type: 'err' });
          render();
        },
      });
    }
  });

  bodyEl.addEventListener('change', async (e) => {
    const tog = e.target.closest('[data-srv-toggle]');
    if (tog) {
      const id = Number(tog.dataset.srvToggle);
      data = {
        ...data,
        services: data.services.map((x) => (x.id === id ? { ...x, is_active: tog.checked } : x)),
      };
      await api.replaceAll('services', data);
      showToast(tog.checked ? 'সার্ভিস সক্রিয় হয়েছে' : 'সার্ভিস নিষ্ক্রিয় হয়েছে');
      return;
    }
    const inqSel = e.target.closest('[data-inq-status]');
    if (inqSel) {
      const id = Number(inqSel.dataset.inqStatus);
      data = {
        ...data,
        inquiries: data.inquiries.map((q) => (q.id === id ? { ...q, status: inqSel.value } : q)),
      };
      await api.replaceAll('services', data);
      showToast('অনুরোধের অবস্থা হালনাগাদ হয়েছে');
    }
  });

  render();
}

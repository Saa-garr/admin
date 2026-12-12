/* ওয়েবসাইট সেটিংস — সেন্ট্রালাইজড বাম ট্যাব মেনু ও ডান ফর্ম (অধ্যায় ১০.২৩) */

import { api } from '../core/api.js';
import { store } from '../core/store.js';
import { ic } from '../core/icons.js';
import { esc } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderPageHeader } from '../components/misc.js';
import { renderInput, renderTextarea, renderSelect, renderToggle, bindFormWidgets } from '../components/form.js';
import { renderImageUploader, bindUploaders } from '../components/uploader.js';
import { showToast } from '../components/toast.js';

const TABS = [
  { id: 'general', label: 'সাধারণ', icon: 'store' },
  { id: 'contact', label: 'যোগাযোগ', icon: 'phone' },
  { id: 'social', label: 'সোশ্যাল লিংক', icon: 'compass' },
  { id: 'seo', label: 'SEO ও অ্যানালিটিক্স', icon: 'search' },
  { id: 'maintenance', label: 'মেইনটেন্যান্স মোড', icon: 'alert-triangle' },
  { id: 'backup', label: 'ডেটা ব্যাকআপ/রিস্টোর', icon: 'download' },
];

export async function mountSettings(root) {
  let settings = await api.list('settings');
  let activeTab = 'general';

  root.querySelector('#tb-settings-head').innerHTML = renderPageHeader({
    title: 'ওয়েবসাইট সেটিংস (SITE)',
    subtitle: 'সাইটের নাম, লোগো, যোগাযোগ, সোশ্যাল, SEO ও মেইনটেন্যান্স মোড',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'ওয়েবসাইট সেটিংস' }],
  });

  const bodyEl = root.querySelector('#tb-settings-body');

  function render() {
    const s = settings;
    const seo = s.seo || {};
    const social = s.social || [];

    bodyEl.innerHTML = `
      <div class="tb-grid">
        <div class="tb-col-4">
          <div class="tb-card tb-stack" style="gap:6px;">
            ${TABS.map((tb) => `
              <button type="button" class="tb-pop-item" data-set-tab="${tb.id}"
                      style="${activeTab === tb.id ? 'background:var(--g);color:#fff;font-weight:700;' : ''}">
                ${ic(tb.icon, 'tb-ic--sm')}<span>${esc(tb.label)}</span>
              </button>`).join('')}
          </div>
        </div>

        <div class="tb-col-8">
          <form id="tb-settings-form" class="tb-card tb-stack">
            <!-- @csrf -->
            ${activeTab === 'general' ? `
              <h2 class="tb-card-title">সাধারণ তথ্য</h2>
              <div class="tb-form-row">
                ${renderInput({ label: 'ওয়েবসাইটের নাম', name: 'site_name', value: s.site_name, required: true })}
                ${renderInput({ label: 'ট্যাগলাইন', name: 'tagline', value: s.tagline })}
              </div>
              <div class="tb-form-row tb-form-row--3">
                ${renderSelect({ label: 'ডিফল্ট ভাষা', name: 'language', value: s.language || 'bn', options: [{ value: 'bn', label: 'বাংলা' }, { value: 'en', label: 'English' }] })}
                ${renderInput({ label: 'মুদ্রা', name: 'currency', value: s.currency || 'BDT', addon: '৳' })}
                ${renderInput({ label: 'টাইম জোন', name: 'timezone', value: s.timezone || 'Asia/Dhaka' })}
              </div>
              <div class="tb-form-row">
                ${renderImageUploader({ label: 'ওয়েবসাইট লোগো', name: 'logo', value: s.logo })}
                ${renderImageUploader({ label: 'ফেভিকন', name: 'favicon', value: s.favicon })}
              </div>
            ` : activeTab === 'contact' ? `
              <h2 class="tb-card-title">যোগাযোগ তথ্য</h2>
              <div class="tb-form-row">
                ${renderInput({ label: 'ফোন নম্বর', name: 'phone', value: s.phone, required: true })}
                ${renderInput({ label: 'WhatsApp নম্বর (8801… ফরম্যাট)', name: 'whatsapp', value: s.whatsapp, required: true, help: 'অবশ্যই 8801 দিয়ে শুরু হতে হবে' })}
              </div>
              ${renderInput({ label: 'ইমেইল', name: 'email', type: 'email', value: s.email })}
              ${renderTextarea({ label: 'ব্যবসার ঠিকানা', name: 'address', value: s.address })}
              ${renderInput({ label: 'গুগল ম্যাপ লিংক', name: 'map_url', value: s.map_url })}
            ` : activeTab === 'social' ? `
              <div class="tb-between">
                <h2 class="tb-card-title">সোশ্যাল মিডিয়া লিংক</h2>
                <button type="button" class="tb-btn tb-btn--outline tb-btn--sm" id="tb-social-add">${ic('plus', 'tb-ic--sm')} নতুন লিংক</button>
              </div>
              <div class="tb-stack" id="tb-social-list" style="gap:8px;">
                ${social.map((sc) => `
                  <div class="tb-form-row" data-social-row>
                    <input type="text" class="tb-input" data-sc-name value="${esc(sc.name)}" placeholder="প্ল্যাটফর্ম (Facebook)">
                    <div class="tb-row" style="flex-wrap:nowrap;">
                      <input type="url" class="tb-input" data-sc-url value="${esc(sc.url)}" placeholder="https://…">
                      <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-rm-sc>${ic('trash-2', 'tb-ic--sm')}</button>
                    </div>
                  </div>`).join('')}
              </div>
            ` : activeTab === 'seo' ? `
              <h2 class="tb-card-title">SEO ও অ্যানালিটিক্স</h2>
              ${renderInput({ label: 'ডিফল্ট মেটা টাইটেল', name: 'meta_title', value: seo.meta_title || '' })}
              ${renderTextarea({ label: 'ডিফল্ট মেটা বিবরণ', name: 'meta_description', value: seo.meta_description || '' })}
              ${renderInput({ label: 'Google Analytics / Pixel ট্র্যাকিং আইডি', name: 'tracking_id', value: seo.tracking_id || '' })}
              ${renderImageUploader({ label: 'ডিফল্ট OG ছবি', name: 'og_image', value: seo.og_image || '' })}
            ` : activeTab === 'maintenance' ? `
              <h2 class="tb-card-title">মেইনটেন্যান্স মোড</h2>
              ${renderToggle({ label: 'মেইনটেন্যান্স মোড চালু করুন (চালু করলে ড্যাশবোর্ডে সতর্কতা ব্যানার দেখাবে)', name: 'maintenance_mode', checked: Boolean(s.maintenance_mode) })}
              ${renderTextarea({ label: 'ভিজিটরকে দেখানো বার্তা', name: 'maintenance_message', value: s.maintenance_message || '' })}
              ${renderInput({ label: 'অনুমোদিত IP তালিকা (কমা দিয়ে)', name: 'maintenance_ips', value: (s.maintenance_ips || []).join(', ') })}
            ` : `
              <h2 class="tb-card-title">সেটিং ব্যাকআপ ও রিস্টোর (JSON)</h2>
              <p class="tb-muted" style="font-size:13.5px;">ওয়েবসাইট ও শপের সব সেটিংস JSON আকারে ডাউনলোড বা ইমপোর্ট করুন।</p>
              <div class="tb-row">
                ${renderButton({ label: 'JSON ব্যাকআপ ডাউনলোড', variant: 'dark', icon: 'download', id: 'tb-set-export' })}
                <label class="tb-btn tb-btn--outline" style="cursor:pointer;">
                  ${ic('upload', 'tb-ic--sm')} <span>JSON থেকে রিস্টোর</span>
                  <input type="file" accept=".json" id="tb-set-import" hidden>
                </label>
              </div>
            `}

            ${activeTab !== 'backup' ? `
              <div class="tb-row" style="justify-content:flex-end;border-top:1px solid var(--bd);padding-top:12px;">
                ${renderButton({ label: 'সেটিংস সংরক্ষণ করুন', variant: 'primary', icon: 'save', type: 'submit' })}
              </div>
            ` : ''}
          </form>
        </div>
      </div>`;

    const formEl = bodyEl.querySelector('#tb-settings-form');
    bindFormWidgets(formEl);
    bindUploaders(formEl);

    formEl.querySelector('#tb-social-add')?.addEventListener('click', () => {
      const div = document.createElement('div');
      div.className = 'tb-form-row';
      div.dataset.socialRow = '';
      div.innerHTML = `<input type="text" class="tb-input" data-sc-name placeholder="প্ল্যাটফর্ম">
        <div class="tb-row" style="flex-wrap:nowrap;">
          <input type="url" class="tb-input" data-sc-url placeholder="https://…">
          <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-rm-sc>${ic('trash-2', 'tb-ic--sm')}</button>
        </div>`;
      formEl.querySelector('#tb-social-list').appendChild(div);
    });

    formEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-rm-sc]')) e.target.closest('[data-social-row]')?.remove();
    });

    formEl.querySelector('#tb-set-export')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tayyib-settings-backup.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('সেটিংস ব্যাকআপ ডাউনলোড হয়েছে');
    });

    formEl.querySelector('#tb-set-import')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(reader.result);
          settings = parsed;
          await api.replaceAll('settings', settings);
          store.emit('data_changed', 'settings');
          showToast('সেটিংস রিস্টোর সম্পন্ন হয়েছে');
          render();
        } catch (err) {
          showToast('অবৈধ JSON ফাইল', { type: 'err' });
        }
      };
      reader.readAsText(file);
    });

    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      let next = { ...settings };
      if (activeTab === 'general') {
        next.site_name = formEl.querySelector('[name="site_name"]').value.trim();
        next.tagline = formEl.querySelector('[name="tagline"]').value.trim();
        next.language = formEl.querySelector('[name="language"]').value;
        next.currency = formEl.querySelector('[name="currency"]').value;
        next.timezone = formEl.querySelector('[name="timezone"]').value;
        next.logo = formEl.querySelector('[name="logo"]').value;
        next.favicon = formEl.querySelector('[name="favicon"]').value;
      } else if (activeTab === 'contact') {
        const wa = formEl.querySelector('[name="whatsapp"]').value.trim();
        if (!/^8801\d{9}$/.test(wa)) {
          return showToast('WhatsApp নম্বর অবশ্যই 8801XXXXXXXXX ফরম্যাটে ১৩ ডিজিট হতে হবে', { type: 'err' });
        }
        next.phone = formEl.querySelector('[name="phone"]').value.trim();
        next.whatsapp = wa;
        next.email = formEl.querySelector('[name="email"]').value.trim();
        next.address = formEl.querySelector('[name="address"]').value.trim();
        next.map_url = formEl.querySelector('[name="map_url"]').value.trim();
      } else if (activeTab === 'social') {
        next.social = [...formEl.querySelectorAll('[data-social-row]')].map((r, i) => ({
          id: `sc_${i}`,
          name: r.querySelector('[data-sc-name]').value.trim(),
          url: r.querySelector('[data-sc-url]').value.trim(),
        })).filter((x) => x.name);
      } else if (activeTab === 'seo') {
        next.seo = {
          meta_title: formEl.querySelector('[name="meta_title"]').value,
          meta_description: formEl.querySelector('[name="meta_description"]').value,
          tracking_id: formEl.querySelector('[name="tracking_id"]').value,
          og_image: formEl.querySelector('[name="og_image"]').value,
        };
      } else if (activeTab === 'maintenance') {
        next.maintenance_mode = formEl.querySelector('[name="maintenance_mode"]').checked;
        next.maintenance_message = formEl.querySelector('[name="maintenance_message"]').value;
        next.maintenance_ips = formEl.querySelector('[name="maintenance_ips"]').value.split(',').map((x) => x.trim()).filter(Boolean);
      }
      settings = next;
      await api.replaceAll('settings', settings);
      store.emit('data_changed', 'settings');
      showToast('সেটিংস সফলভাবে সংরক্ষিত হয়েছে');
      render();
    });
  }

  bodyEl.addEventListener('click', (e) => {
    const tb = e.target.closest('[data-set-tab]');
    if (tb) {
      activeTab = tb.dataset.setTab;
      render();
    }
  });

  render();
}

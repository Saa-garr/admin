/* শপ ও পণ্য পেজ সেটিংস (অধ্যায় ১০.৬) */

import { api } from '../core/api.js';
import { ic } from '../core/icons.js';
import { esc, bn } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderPageHeader, renderSortableList } from '../components/misc.js';
import { renderFormSection, renderFormRow, renderInput, renderSelect, renderToggle, bindFormWidgets } from '../components/form.js';
import { showToast } from '../components/toast.js';

export async function mountShopSettings(root) {
  let settings = await api.list('settings');
  const ss = settings.shop_settings || {};

  root.querySelector('#tb-shopset-head').innerHTML = renderPageHeader({
    title: 'শপ ও পণ্য পেজ সেটিংস',
    subtitle: 'শপ গ্রিড কলাম, ফিল্টার, ব্যাজ, ট্যাব ক্রম ও WhatsApp অর্ডার বাটন',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'শপ ও পণ্য পেজ সেটিংস' }],
  });

  const tabLabels = { description: 'বিবরণ', specs: 'স্পেসিফিকেশন', reviews: 'রিভিউ (ভবিষ্যৎ)' };
  const tabsOrder = ss.product_tabs_order || ['description', 'specs', 'reviews'];

  const bodyEl = root.querySelector('#tb-shopset-body');
  bodyEl.innerHTML = `
    <form id="tb-shopset-form" class="tb-form-layout">
      <!-- @csrf -->
      <div class="tb-stack">
        ${renderFormSection({
          title: 'শপ পেজ গ্রিড ও সর্টিং',
          bodyHtml: [
            renderFormRow([
              renderInput({ label: 'প্রতি পেজে পণ্য সংখ্যা', name: 'per_page', type: 'number', value: ss.per_page || 12 }),
              renderSelect({ label: 'ডেস্কটপে কলাম', name: 'desktop_cols', value: ss.desktop_cols || 4, options: [{ value: 3, label: '৩ কলাম' }, { value: 4, label: '৪ কলাম (ডিফল্ট)' }] }),
              renderSelect({ label: 'মোবাইলে কলাম', name: 'mobile_cols', value: ss.mobile_cols || 2, options: [{ value: 1, label: '১ কলাম' }, { value: 2, label: '২ কলাম (ডিফল্ট)' }] }),
            ], 3),
            renderSelect({
              label: 'ডিফল্ট সর্ট অর্ডার',
              name: 'default_sort',
              value: ss.default_sort || 'popular',
              options: [
                { value: 'popular', label: 'জনপ্রিয়তা অনুযায়ী' },
                { value: 'newest', label: 'নতুন আগমন' },
                { value: 'price_asc', label: 'দাম: কম থেকে বেশি' },
                { value: 'price_desc', label: 'দাম: বেশি থেকে কম' },
              ],
            }),
          ].join(''),
        })}

        ${renderFormSection({
          title: 'কার্ড ও পণ্য পেজের ডিসপ্লে অপশন',
          bodyHtml: `<div class="tb-grid-2">
            ${renderToggle({ label: 'সাইড/টপ ফিল্টার চালু রাখুন', name: 'enable_filters', checked: ss.enable_filters !== false })}
            ${renderToggle({ label: '"% ছাড়" ব্যাজ দেখান', name: 'show_discount_badge', checked: ss.show_discount_badge !== false })}
            ${renderToggle({ label: '"নতুন" ব্যাজ দেখান', name: 'show_new_badge', checked: ss.show_new_badge !== false })}
            ${renderToggle({ label: 'স্টক সংখ্যা দেখান', name: 'show_stock_count', checked: ss.show_stock_count !== false })}
            ${renderToggle({ label: '"সম্পর্কিত পণ্য" দেখান', name: 'show_related', checked: ss.show_related !== false })}
            ${renderToggle({ label: '"আপনার জন্য আরও" সাজেশন', name: 'show_you_may_like', checked: ss.show_you_may_like !== false })}
            ${renderToggle({ label: 'WhatsApp সরাসরি অর্ডার বাটন', name: 'show_whatsapp_order', checked: ss.show_whatsapp_order !== false })}
          </div>`,
        })}

        ${renderFormSection({
          title: 'পণ্য পেজের ট্যাব ক্রম (ড্র্যাগ করে সাজান)',
          bodyHtml: renderSortableList({
            id: 'tb-ptabs-sort',
            items: tabsOrder.map((tid) => ({ id: tid, label: tabLabels[tid] || tid })),
          }),
        })}
      </div>

      <aside class="tb-sticky-panel tb-stack">
        <div class="tb-card tb-stack">
          <h3 class="tb-card-title">ছোট লাইভ প্রিভিউ</h3>
          <div class="tb-preview-box tb-stack" style="gap:10px;">
            <div class="tb-between">
              <span class="tb-badge tb-badge--ok" id="prev-disc-badge">১১% ছাড়</span>
              <span class="tb-badge tb-badge--warn" id="prev-new-badge">নতুন</span>
            </div>
            <div style="font-weight:700;">খাঁটি গাওয়া ঘি ৫০০ গ্রাম</div>
            <div style="color:var(--gold);font-weight:700;font-size:18px;">৳১,২৫০ <s class="tb-muted" style="font-size:13px;">৳১,৪০০</s></div>
            <div class="tb-muted" id="prev-stock-txt" style="font-size:12px;">স্টক: ৪০টি উপলব্ধ</div>
            <div class="tb-btn tb-btn--primary tb-btn--sm tb-btn--full">কার্টে যোগ করুন</div>
            <div class="tb-btn tb-btn--dark tb-btn--sm tb-btn--full" id="prev-wa-btn">${ic('whatsapp', 'tb-ic--sm')} WhatsApp-এ অর্ডার</div>
          </div>
          ${renderButton({ label: 'সেটিংস সংরক্ষণ', variant: 'primary', icon: 'save', full: true, type: 'submit' })}
        </div>
      </aside>
    </form>`;

  const formEl = bodyEl.querySelector('#tb-shopset-form');
  bindFormWidgets(formEl);
  if (window.Sortable) window.Sortable.create(formEl.querySelector('#tb-ptabs-sort'));

  const syncPreview = () => {
    formEl.querySelector('#prev-disc-badge').hidden = !formEl.querySelector('[name="show_discount_badge"]').checked;
    formEl.querySelector('#prev-new-badge').hidden = !formEl.querySelector('[name="show_new_badge"]').checked;
    formEl.querySelector('#prev-stock-txt').hidden = !formEl.querySelector('[name="show_stock_count"]').checked;
    formEl.querySelector('#prev-wa-btn').hidden = !formEl.querySelector('[name="show_whatsapp_order"]').checked;
  };
  formEl.addEventListener('change', syncPreview);
  syncPreview();

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    const order = [...formEl.querySelectorAll('#tb-ptabs-sort [data-sort-item]')].map((el) => el.dataset.id);
    const updatedShop = {
      per_page: Number(formEl.querySelector('[name="per_page"]').value || 12),
      desktop_cols: Number(formEl.querySelector('[name="desktop_cols"]').value || 4),
      mobile_cols: Number(formEl.querySelector('[name="mobile_cols"]').value || 2),
      default_sort: formEl.querySelector('[name="default_sort"]').value,
      enable_filters: formEl.querySelector('[name="enable_filters"]').checked,
      show_discount_badge: formEl.querySelector('[name="show_discount_badge"]').checked,
      show_new_badge: formEl.querySelector('[name="show_new_badge"]').checked,
      show_stock_count: formEl.querySelector('[name="show_stock_count"]').checked,
      show_related: formEl.querySelector('[name="show_related"]').checked,
      show_you_may_like: formEl.querySelector('[name="show_you_may_like"]').checked,
      show_whatsapp_order: formEl.querySelector('[name="show_whatsapp_order"]').checked,
      product_tabs_order: order,
    };
    await api.replaceAll('settings', { ...settings, shop_settings: updatedShop });
    showToast(`শপ সেটিংস সংরক্ষিত হয়েছে (${bn(updatedShop.desktop_cols)} কলাম ডেস্কটপ)`);
  });
}

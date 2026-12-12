/* অফার পপআপ ম্যানেজার (অধ্যায় ১০.২২ — popup.js নিয়ন্ত্রণ) */

import { api } from '../core/api.js';
import { ic } from '../core/icons.js';
import { esc } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderPageHeader } from '../components/misc.js';
import { renderInput, renderSelect, renderToggle, renderColorPicker, bindFormWidgets } from '../components/form.js';
import { renderImageUploader, bindUploaders } from '../components/uploader.js';
import { showToast } from '../components/toast.js';

export async function mountPopups(root) {
  let popups = await api.list('popups');
  let selectedId = popups.slides?.[0]?.id || 1;

  root.querySelector('#tb-popup-head').innerHTML = renderPageHeader({
    title: 'অফার পপআপ (popup.js)',
    subtitle: 'ওয়েবসাইটে ঢুকলেই প্রদর্শিত অফার পপআপ স্লাইড, ট্রিগার ও সময়সূচি',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'অফার পপআপ' }],
    actionsHtml: renderButton({ label: 'নতুন স্লাইড যোগ', variant: 'primary', icon: 'plus', id: 'tb-pp-add' }),
  });

  const bodyEl = root.querySelector('#tb-popup-body');

  function render() {
    const slides = popups.slides || [];
    const activeSlide = slides.find((s) => s.id === selectedId) || slides[0];

    bodyEl.innerHTML = `
      <div class="tb-grid">
        <div class="tb-col-4 tb-stack">
          <div class="tb-card tb-stack">
            <h2 class="tb-card-title" style="font-size:16px;">পপআপ স্লাইডসমূহ</h2>
            <div class="tb-stack" style="gap:8px;">
              ${slides.map((s) => `
                <button type="button" class="tb-pop-item" data-pp-sel="${s.id}"
                        style="justify-content:space-between;${s.id === activeSlide?.id ? 'background:var(--warn-bg);border:1px solid var(--gold);' : 'border:1px solid var(--bd);'}">
                  <div style="text-align:left;">
                    <div style="font-weight:700;">${esc(s.badge || s.title1)}</div>
                    <div class="tb-muted" style="font-size:12px;">${esc(s.title1)} ${esc(s.title2)}</div>
                  </div>
                  <span class="tb-badge tb-badge--${s.is_active ? 'ok' : 'neutral'}">${s.is_active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}</span>
                </button>`).join('')}
            </div>
          </div>

          <div class="tb-card tb-stack">
            <h3 class="tb-card-title" style="font-size:16px;">গ্লোবাল ট্রিগার ও ফ্রিকোয়েন্সি</h3>
            ${renderToggle({ label: 'পপআপ চালু রাখুন (POPUP.on)', name: 'pp_on', checked: popups.enabled !== false })}
            ${renderSelect({
              label: 'ট্রিগার',
              name: 'pp_trigger',
              value: popups.trigger || 'delay',
              options: [
                { value: 'immediate', label: 'ঢুকলেই দেখাবে' },
                { value: 'delay', label: 'নির্দিষ্ট মিলিসেকেন্ড পর' },
                { value: 'scroll', label: 'স্ক্রল করলে' },
              ],
            })}
            ${renderInput({ label: 'বিলম্ব (ms)', name: 'pp_delay', type: 'number', value: popups.delay_ms || 800 })}
            ${renderSelect({
              label: 'কতবার দেখাবে',
              name: 'pp_freq',
              value: popups.frequency || 'session',
              options: [
                { value: 'session', label: 'প্রতি সেশনে একবার' },
                { value: 'day', label: 'প্রতিদিন একবার' },
                { value: 'always', label: 'প্রতিবার পেজ লোডে' },
              ],
            })}
            ${renderInput({ label: 'যে পেজ বাদ থাকবে (skip)', name: 'pp_skip', value: (popups.skip_pages || []).join(', ') })}
            ${renderButton({ label: 'ট্রিগার সংরক্ষণ', variant: 'dark', full: true, id: 'tb-pp-global-save' })}
          </div>
        </div>

        <div class="tb-col-8 tb-stack">
          ${activeSlide ? `
            <form id="tb-pp-slide-form" class="tb-card tb-stack">
              <!-- @csrf -->
              <div class="tb-between">
                <h2 class="tb-card-title">স্লাইড সম্পাদনা</h2>
                ${renderToggle({ label: 'স্লাইড সক্রিয়', name: 'is_active', checked: activeSlide.is_active })}
              </div>
              <div class="tb-form-row tb-form-row--3">
                ${renderInput({ label: 'ছোট ব্যাজ', name: 'badge', value: activeSlide.badge })}
                ${renderInput({ label: 'প্রথম লাইন', name: 'title1', value: activeSlide.title1, required: true })}
                ${renderInput({ label: 'হাইলাইট লাইন', name: 'title2', value: activeSlide.title2 })}
              </div>
              ${renderInput({ label: 'উপ-লেখা', name: 'subtitle', value: activeSlide.subtitle })}
              <div class="tb-form-row tb-form-row--3">
                ${renderInput({ label: 'কুপন কোড (ঐচ্ছিক)', name: 'coupon_code', value: activeSlide.coupon_code || '' })}
                ${renderInput({ label: 'বাটনের লেখা', name: 'btn_text', value: activeSlide.btn_text })}
                ${renderInput({ label: 'বাটন লিংক', name: 'link', value: activeSlide.link })}
              </div>
              <div class="tb-form-row">
                ${renderInput({ label: 'শুরু তারিখ', name: 'starts_at', type: 'date', value: activeSlide.starts_at })}
                ${renderInput({ label: 'শেষ তারিখ', name: 'ends_at', type: 'date', value: activeSlide.ends_at })}
              </div>
              <div class="tb-form-row">
                ${renderImageUploader({ label: 'ব্যাকগ্রাউন্ড ছবি', name: 'bg_img', value: activeSlide.bg_img })}
                ${renderColorPicker({ label: 'ওভারলে রং', name: 'overlay_color', value: activeSlide.overlay_color || '#14573a' })}
              </div>
              <div class="tb-row" style="justify-content:flex-end;">
                ${renderButton({ label: 'স্লাইড সংরক্ষণ', variant: 'primary', icon: 'save', type: 'submit' })}
              </div>
            </form>

            <div class="tb-card tb-stack">
              <h3 class="tb-card-title" style="font-size:16px;">পপআপ লাইভ প্রিভিউ</h3>
              <div style="position:relative;border-radius:var(--r-xl);overflow:hidden;padding:28px;color:#fff;background:${esc(activeSlide.overlay_color || '#14573a')};min-height:190px;display:flex;flex-direction:column;justify-content:center;gap:8px;">
                ${activeSlide.badge ? `<span class="tb-badge tb-badge--warn" style="align-self:flex-start;">${esc(activeSlide.badge)}</span>` : ''}
                <h2 style="color:#fff;margin:0;">${esc(activeSlide.title1)} <span style="color:#ffd978;">${esc(activeSlide.title2)}</span></h2>
                <p style="opacity:0.9;font-size:14px;">${esc(activeSlide.subtitle)}</p>
                <div class="tb-row" style="margin-top:6px;">
                  ${activeSlide.coupon_code ? `<span class="tb-badge" style="background:rgba(255,255,255,0.2);color:#fff;">কোড: ${esc(activeSlide.coupon_code)}</span>` : ''}
                  <span class="tb-btn tb-btn--primary tb-btn--sm">${esc(activeSlide.btn_text || 'কিনুন')} ${ic('arrow-right', 'tb-ic--sm')}</span>
                </div>
              </div>
            </div>
          ` : ''}
        </div>
      </div>`;

    bindFormWidgets(bodyEl);
    bindUploaders(bodyEl);

    bodyEl.querySelector('#tb-pp-slide-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const updated = {
        ...activeSlide,
        badge: f.querySelector('[name="badge"]').value,
        title1: f.querySelector('[name="title1"]').value,
        title2: f.querySelector('[name="title2"]').value,
        subtitle: f.querySelector('[name="subtitle"]').value,
        coupon_code: f.querySelector('[name="coupon_code"]').value.trim(),
        btn_text: f.querySelector('[name="btn_text"]').value,
        link: f.querySelector('[name="link"]').value,
        starts_at: f.querySelector('[name="starts_at"]').value,
        ends_at: f.querySelector('[name="ends_at"]').value,
        bg_img: f.querySelector('[name="bg_img"]').value,
        overlay_color: f.querySelector('[name="overlay_color"]').value,
        is_active: f.querySelector('[name="is_active"]').checked,
      };
      popups = { ...popups, slides: popups.slides.map((s) => (s.id === activeSlide.id ? updated : s)) };
      await api.replaceAll('popups', popups);
      showToast('পপআপ স্লাইড সংরক্ষিত হয়েছে');
      render();
    });
  }

  root.querySelector('#tb-pp-add')?.addEventListener('click', async () => {
    const newSlide = {
      id: Date.now(), badge: 'নতুন অফার', title1: 'বিশেষ ছাড়', title2: '২০% পর্যন্ত',
      subtitle: 'সীমিত সময়ের জন্য', coupon_code: '', btn_text: 'এখনই দেখুন', link: 'shop.html',
      bg_img: 'assets/img/popup/popup-bg-welcome.jpg', overlay_color: '#14573a',
      starts_at: '2026-11-30', ends_at: '2026-12-31', is_active: true,
    };
    popups = { ...popups, slides: [...(popups.slides || []), newSlide] };
    selectedId = newSlide.id;
    await api.replaceAll('popups', popups);
    showToast('নতুন পপআপ স্লাইড যোগ হয়েছে');
    render();
  });

  bodyEl.addEventListener('click', async (e) => {
    const sel = e.target.closest('[data-pp-sel]');
    if (sel) {
      selectedId = Number(sel.dataset.ppSel);
      render();
      return;
    }
    if (e.target.closest('#tb-pp-global-save')) {
      popups = {
        ...popups,
        enabled: bodyEl.querySelector('[name="pp_on"]').checked,
        trigger: bodyEl.querySelector('[name="pp_trigger"]').value,
        delay_ms: Number(bodyEl.querySelector('[name="pp_delay"]').value || 800),
        frequency: bodyEl.querySelector('[name="pp_freq"]').value,
        skip_pages: bodyEl.querySelector('[name="pp_skip"]').value.split(',').map((s) => s.trim()).filter(Boolean),
      };
      await api.replaceAll('popups', popups);
      showToast('পপআপ ট্রিগার সেটিংস সংরক্ষিত হয়েছে');
    }
  });

  render();
}

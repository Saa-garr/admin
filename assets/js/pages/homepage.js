/* ব্যানার ও হোমপেজ সেকশন ম্যানেজার (অধ্যায় ১০.৭) */

import { api } from '../core/api.js';
import { ic } from '../core/icons.js';
import { esc, bn } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderStatusBadge } from '../components/card.js';
import { renderPageHeader, renderTabs, bindTabs } from '../components/misc.js';
import { renderInput, renderSelect, renderToggle, bindFormWidgets } from '../components/form.js';
import { renderImageUploader, bindUploaders } from '../components/uploader.js';
import { openOverlay, openConfirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';

function bannerScheduleState(b) {
  const today = '2026-11-30';
  if (b.starts_at && b.starts_at > today) return 'scheduled';
  if (b.ends_at && b.ends_at < today) return 'expired';
  return 'active';
}

export async function mountHomepage(root) {
  let data = await api.list('banners');
  if (Array.isArray(data)) data = { banners: [], sections: [] };
  let activeTab = 'banners';
  let previewDevice = 'desktop';

  root.querySelector('#tb-hp-head').innerHTML = renderPageHeader({
    title: 'ব্যানার ও হোমপেজ',
    subtitle: 'কোনো কোড না ছুঁয়ে হিরো ব্যানার ও হোমপেজ সেকশন নিয়ন্ত্রণ করুন',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'ব্যানার ও হোমপেজ' }],
    actionsHtml: renderButton({ label: 'নতুন ব্যানার যোগ', variant: 'primary', icon: 'plus', id: 'tb-hp-add-banner' }),
  });

  const bodyEl = root.querySelector('#tb-hp-body');

  function openBannerModal(banner = null) {
    const b = banner || {
      slot: 'main', badge: '', title: '', subtitle: '', btn_text: 'দেখুন', link: 'shop.html',
      desktop_img: '', mobile_img: '', starts_at: '2026-11-30', ends_at: '2026-12-31',
      order: (data.banners?.length || 0) + 1, is_active: true,
    };

    openOverlay({
      title: banner ? `সম্পাদনা: ${b.title}` : 'নতুন ব্যানার যোগ করুন',
      mode: 'drawer',
      size: 'lg',
      bodyHtml: `<form id="tb-banner-form" class="tb-stack">
        <!-- @csrf -->
        <div class="tb-form-row">
          ${renderSelect({
            label: 'স্লাইডার অবস্থান',
            name: 'slot',
            value: b.slot,
            options: [{ value: 'main', label: 'প্রধান স্লাইডার (বামে বড়)' }, { value: 'side', label: 'সাইড / ব্র্যান্ড স্লাইডার (ডানে)' }],
          })}
          ${renderInput({ label: 'ছোট ব্যাজ', name: 'badge', value: b.badge, placeholder: 'Tayyib Agro' })}
        </div>
        <div class="tb-form-row">
          ${renderInput({ label: 'শিরোনাম', name: 'title', value: b.title, required: true })}
          ${renderInput({ label: 'উপ-শিরোনাম', name: 'subtitle', value: b.subtitle })}
        </div>
        <div class="tb-form-row">
          ${renderInput({ label: 'বাটনের লেখা', name: 'btn_text', value: b.btn_text })}
          ${renderInput({ label: 'রিডাইরেক্ট লিংক URL', name: 'link', value: b.link })}
        </div>
        <div class="tb-form-row">
          ${renderInput({ label: 'শুরু তারিখ', name: 'starts_at', type: 'date', value: b.starts_at })}
          ${renderInput({ label: 'শেষ তারিখ', name: 'ends_at', type: 'date', value: b.ends_at })}
        </div>
        <div class="tb-form-row">
          ${renderImageUploader({ label: 'ডেস্কটপ ছবি (১৬০০×৬৭০)', name: 'desktop_img', value: b.desktop_img, hint: 'প্রধান ব্যানার ১৬০০×৬৭০ px, ≤২০০KB' })}
          ${renderImageUploader({ label: 'মোবাইল ছবি (আলাদা)', name: 'mobile_img', value: b.mobile_img, hint: 'মোবাইল ভিউয়ের জন্য আলাদা ছবি' })}
        </div>
        ${renderToggle({ label: 'সক্রিয়', name: 'is_active', checked: b.is_active })}
      </form>`,
      footerHtml: `
        ${renderButton({ label: 'বাতিল', variant: 'ghost', attrs: 'data-close-overlay' })}
        ${renderButton({ label: 'সংরক্ষণ করুন', variant: 'primary', icon: 'save', id: 'tb-banner-save' })}`,
      onMount: (ov, close) => {
        const f = ov.querySelector('#tb-banner-form');
        bindFormWidgets(f);
        bindUploaders(f);
        ov.querySelector('#tb-banner-save')?.addEventListener('click', async () => {
          const title = f.querySelector('[name="title"]').value.trim();
          if (!title) return showToast('ব্যানারের শিরোনাম লিখুন', { type: 'err' });
          const nextItem = {
            id: b.id || Date.now(),
            slot: f.querySelector('[name="slot"]').value,
            badge: f.querySelector('[name="badge"]').value,
            title,
            subtitle: f.querySelector('[name="subtitle"]').value,
            btn_text: f.querySelector('[name="btn_text"]').value,
            link: f.querySelector('[name="link"]').value,
            starts_at: f.querySelector('[name="starts_at"]').value,
            ends_at: f.querySelector('[name="ends_at"]').value,
            desktop_img: f.querySelector('[name="desktop_img"]').value,
            mobile_img: f.querySelector('[name="mobile_img"]').value,
            order: b.order || 1,
            is_active: f.querySelector('[name="is_active"]').checked,
          };
          const list = [...(data.banners || [])];
          if (banner) {
            const idx = list.findIndex((x) => x.id === b.id);
            if (idx >= 0) list[idx] = nextItem;
          } else {
            list.push(nextItem);
          }
          data = { ...data, banners: list };
          await api.replaceAll('banners', data);
          close();
          showToast('ব্যানার সংরক্ষিত হয়েছে');
          render();
        });
      },
    });
  }

  function renderBannerCard(b) {
    const sch = bannerScheduleState(b);
    const imgUrl = previewDevice === 'mobile' ? (b.mobile_img || b.desktop_img) : b.desktop_img;
    return `
      <div class="tb-card tb-card--compact tb-stack" data-sort-item data-banner-id="${b.id}" style="gap:10px;">
        <div class="tb-between">
          <div class="tb-row" style="gap:6px;">
            <span class="tb-drag-handle">${ic('grip-vertical', 'tb-ic--sm')}</span>
            ${renderStatusBadge(sch, sch === 'active' ? 'চলমান' : sch === 'scheduled' ? 'শিডিউলড' : 'মেয়াদোত্তীর্ণ')}
          </div>
          <label class="tb-toggle" style="min-height:30px;">
            <input type="checkbox" data-banner-tog="${b.id}" ${b.is_active ? 'checked' : ''} aria-label="সক্রিয়">
            <span class="tb-toggle-track"></span>
          </label>
        </div>
        <img src="../${esc(imgUrl || 'assets/img/logo.jpg')}" alt="${esc(b.title)}"
             style="width:100%;height:${previewDevice === 'mobile' ? '150px' : '120px'};object-fit:cover;border-radius:var(--r-md);border:1px solid var(--bd);">
        <div>
          <strong style="font-size:14.5px;">${esc(b.title)}</strong>
          <div class="tb-muted" style="font-size:12px;">${esc(b.subtitle)}</div>
        </div>
        <div class="tb-between" style="margin-top:auto;">
          <span class="tb-muted" style="font-size:11.5px;">${esc(b.starts_at)} → ${esc(b.ends_at)}</span>
          <div class="tb-row" style="gap:4px;">
            <button type="button" class="tb-btn-ic" data-banner-edit="${b.id}" aria-label="সম্পাদনা">${ic('pencil', 'tb-ic--sm')}</button>
            <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-banner-del="${b.id}" aria-label="মুছুন">${ic('trash-2', 'tb-ic--sm')}</button>
          </div>
        </div>
      </div>`;
  }

  function render() {
    const banners = [...(data.banners || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
    const mainBanners = banners.filter((b) => b.slot === 'main');
    const sideBanners = banners.filter((b) => b.slot === 'side');
    const sections = [...(data.sections || [])].sort((a, b) => (a.order || 0) - (b.order || 0));

    bodyEl.innerHTML = `
      <div class="tb-between">
        <div id="tb-hp-tabs" style="flex:1;"></div>
        ${activeTab === 'banners' ? `
          <div class="tb-row">
            <button type="button" class="tb-btn tb-btn--sm ${previewDevice === 'desktop' ? 'tb-btn--dark' : 'tb-btn--outline'}" data-dev="desktop">${ic('monitor', 'tb-ic--sm')} ডেস্কটপ</button>
            <button type="button" class="tb-btn tb-btn--sm ${previewDevice === 'mobile' ? 'tb-btn--dark' : 'tb-btn--outline'}" data-dev="mobile">${ic('smartphone', 'tb-ic--sm')} মোবাইল</button>
          </div>
        ` : ''}
      </div>

      ${activeTab === 'banners' ? `
        <div class="tb-stack">
          <div class="tb-card tb-stack">
            <h2 class="tb-card-title">প্রধান স্লাইডার (বামের বড় — SLIDES)</h2>
            <div class="tb-grid-3" id="tb-main-banners">${mainBanners.map(renderBannerCard).join('')}</div>
          </div>
          <div class="tb-card tb-stack">
            <h2 class="tb-card-title">সাইড / ব্র্যান্ড স্লাইডার (ডানের — SIDES)</h2>
            <div class="tb-grid-3" id="tb-side-banners">${sideBanners.map(renderBannerCard).join('')}</div>
          </div>
        </div>
      ` : `
        <div class="tb-grid">
          <div class="tb-col-8">
            <div class="tb-card tb-stack">
              <div class="tb-between">
                <h2 class="tb-card-title">হোমপেজ সেকশন ক্রম ও নিয়ন্ত্রণ</h2>
                <span class="tb-muted" style="font-size:12px;">ড্র্যাগ করে ক্রম বদলান</span>
              </div>
              <div class="tb-sortable" id="tb-hp-sections">
                ${sections.map((s) => `
                  <div class="tb-sort-item" data-sort-item data-sec-id="${esc(s.id)}">
                    <div class="tb-row" style="gap:10px;min-width:0;flex:1;">
                      <span class="tb-drag-handle">${ic('grip-vertical', 'tb-ic--sm')}</span>
                      <div style="min-width:0;">
                        <div style="font-weight:700;font-size:14px;">${esc(s.title)}</div>
                        <div class="tb-muted" style="font-size:12px;">${esc(s.subtitle)} · প্রদর্শন: ${bn(s.count)}টি</div>
                      </div>
                    </div>
                    <div class="tb-row" style="gap:4px;">
                      <button type="button" class="tb-btn-ic" data-sec-eye="${esc(s.id)}" aria-label="দেখান/লুকান" title="${s.visible ? 'দৃশ্যমান' : 'লুকানো'}">
                        ${ic(s.visible ? 'eye' : 'eye-off', 'tb-ic--sm')}
                      </button>
                      <button type="button" class="tb-btn-ic" data-sec-edit="${esc(s.id)}" aria-label="সেটিংস">
                        ${ic('settings', 'tb-ic--sm')}
                      </button>
                    </div>
                  </div>`).join('')}
              </div>
            </div>
          </div>

          <div class="tb-col-4">
            <div class="tb-card tb-stack">
              <h3 class="tb-card-title">হোমপেজ লাইভ প্রিভিউ</h3>
              <div class="tb-preview-box tb-stack" style="gap:8px;">
                ${sections.filter((s) => s.visible).map((s) => `
                  <div style="padding:10px;background:var(--surface);border:1px solid var(--bd);border-radius:var(--r-sm);">
                    <div class="tb-between">
                      <strong style="font-size:13px;color:var(--g);">${esc(s.title)}</strong>
                      <span class="tb-muted" style="font-size:11px;">${bn(s.count)} আইটেম</span>
                    </div>
                    <div class="tb-muted" style="font-size:11.5px;">${esc(s.subtitle)}</div>
                  </div>`).join('')}
              </div>
            </div>
          </div>
        </div>
      `}`;

    const tabsEl = bodyEl.querySelector('#tb-hp-tabs');
    tabsEl.innerHTML = renderTabs({
      activeId: activeTab,
      tabs: [
        { id: 'banners', label: 'হিরো ব্যানার', count: banners.length },
        { id: 'sections', label: 'হোমপেজ সেকশন', count: sections.length },
      ],
    });
    bindTabs(tabsEl, (id) => { activeTab = id; render(); });

    if (window.Sortable) {
      const secWrap = bodyEl.querySelector('#tb-hp-sections');
      if (secWrap) {
        window.Sortable.create(secWrap, {
          onEnd: async () => {
            const ids = [...secWrap.querySelectorAll('[data-sec-id]')].map((el) => el.dataset.secId);
            const nextSecs = ids.map((id, i) => ({ ...data.sections.find((s) => s.id === id), order: i + 1 }));
            data = { ...data, sections: nextSecs };
            await api.replaceAll('banners', data);
            showToast('হোমপেজ সেকশন ক্রম আপডেট হয়েছে');
            render();
          },
        });
      }
      ['#tb-main-banners', '#tb-side-banners'].forEach((sel) => {
        const el = bodyEl.querySelector(sel);
        if (el) window.Sortable.create(el);
      });
    }
  }

  root.querySelector('#tb-hp-add-banner')?.addEventListener('click', () => openBannerModal(null));

  bodyEl.addEventListener('click', async (e) => {
    const devBtn = e.target.closest('[data-dev]');
    if (devBtn) {
      previewDevice = devBtn.dataset.dev;
      render();
      return;
    }
    const bEdit = e.target.closest('[data-banner-edit]');
    if (bEdit) {
      const b = data.banners.find((x) => x.id === Number(bEdit.dataset.bannerEdit));
      if (b) openBannerModal(b);
      return;
    }
    const bDel = e.target.closest('[data-banner-del]');
    if (bDel) {
      const id = Number(bDel.dataset.bannerDel);
      openConfirmDialog({
        title: 'ব্যানার মুছবেন?',
        message: 'এই ব্যানারটি মুছে ফেললে আর ফেরানো যাবে না।',
        onConfirm: async () => {
          data = { ...data, banners: data.banners.filter((x) => x.id !== id) };
          await api.replaceAll('banners', data);
          showToast('ব্যানার মুছে ফেলা হয়েছে', { type: 'err' });
          render();
        },
      });
      return;
    }
    const eye = e.target.closest('[data-sec-eye]');
    if (eye) {
      const sid = eye.dataset.secEye;
      data = { ...data, sections: data.sections.map((s) => (s.id === sid ? { ...s, visible: !s.visible } : s)) };
      await api.replaceAll('banners', data);
      showToast('সেকশন দৃশ্যমানতা আপডেট হয়েছে');
      render();
      return;
    }
    const secEdit = e.target.closest('[data-sec-edit]');
    if (secEdit) {
      const s = data.sections.find((x) => x.id === secEdit.dataset.secEdit);
      if (!s) return;
      openOverlay({
        title: `সেকশন সেটিংস: ${s.title}`,
        size: 'sm',
        bodyHtml: `<div class="tb-stack">
          ${renderInput({ label: 'শিরোনাম', name: 's_title', value: s.title })}
          ${renderInput({ label: 'উপ-শিরোনাম', name: 's_sub', value: s.subtitle })}
          ${renderInput({ label: 'আইটেম সংখ্যা', name: 's_cnt', type: 'number', value: s.count })}
          ${renderInput({ label: '"সব দেখুন" লিংক', name: 's_link', value: s.link })}
        </div>`,
        footerHtml: renderButton({ label: 'সংরক্ষণ', variant: 'primary', id: 'tb-sec-save' }),
        onMount: (ov, close) => {
          ov.querySelector('#tb-sec-save')?.addEventListener('click', async () => {
            data = {
              ...data,
              sections: data.sections.map((x) =>
                x.id === s.id
                  ? {
                      ...x,
                      title: ov.querySelector('[name="s_title"]').value,
                      subtitle: ov.querySelector('[name="s_sub"]').value,
                      count: Number(ov.querySelector('[name="s_cnt"]').value || 4),
                      link: ov.querySelector('[name="s_link"]').value,
                    }
                  : x
              ),
            };
            await api.replaceAll('banners', data);
            close();
            showToast('সেকশন সংরক্ষিত হয়েছে');
            render();
          });
        },
      });
    }
  });

  bodyEl.addEventListener('change', async (e) => {
    const tog = e.target.closest('[data-banner-tog]');
    if (tog) {
      const id = Number(tog.dataset.bannerTog);
      data = { ...data, banners: data.banners.map((x) => (x.id === id ? { ...x, is_active: tog.checked } : x)) };
      await api.replaceAll('banners', data);
      showToast('ব্যানার স্ট্যাটাস হালনাগাদ হয়েছে');
    }
  });

  render();
}

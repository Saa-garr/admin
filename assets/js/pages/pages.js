/* ওয়েবসাইট পেজ ব্যবস্থাপনা (অধ্যায় ১০.১৪ — মিশন, FAQ, যোগাযোগ ও নীতিমালা) */

import { api } from '../core/api.js';
import { ic } from '../core/icons.js';
import { esc, bn, sanitizeHtml, formatDate } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderStatusBadge } from '../components/card.js';
import { renderPageHeader } from '../components/misc.js';
import { renderInput, renderTextarea, renderToggle, renderRichText, bindFormWidgets } from '../components/form.js';
import { showToast } from '../components/toast.js';

export async function mountWebsitePages(root) {
  let pages = await api.list('pages');
  let selectedId = pages[0]?.id || 'mission';

  root.querySelector('#tb-pages-head').innerHTML = renderPageHeader({
    title: 'ওয়েবসাইট পেজ',
    subtitle: 'আমাদের লক্ষ্য, FAQ, যোগাযোগ ও নীতিমালা পেজ সম্পাদনা',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'ওয়েবসাইট পেজ' }],
  });

  const bodyEl = root.querySelector('#tb-pages-body');

  function render() {
    const p = pages.find((x) => x.id === selectedId) || pages[0];
    if (!p) return;

    bodyEl.innerHTML = `
      <div class="tb-grid">
        <div class="tb-col-4 tb-stack">
          <div class="tb-card tb-stack">
            <h2 class="tb-card-title" style="font-size:16px;">পেজ তালিকা</h2>
            <div class="tb-stack" style="gap:6px;">
              ${pages.map((pg) => `
                <button type="button" class="tb-pop-item" data-select-page="${esc(pg.id)}"
                        style="justify-content:space-between;${pg.id === p.id ? 'background:var(--warn-bg);border:1px solid var(--gold);' : 'border:1px solid var(--bd);'}">
                  <span style="font-weight:600;">${esc(pg.title)}</span>
                  ${renderStatusBadge(pg.published ? 'active' : 'draft', pg.published ? 'প্রকাশিত' : 'ড্রাফট')}
                </button>`).join('')}
            </div>
          </div>

          <div class="tb-card tb-stack">
            <h3 class="tb-card-title" style="font-size:15px;">সংস্করণ ইতিহাস</h3>
            <div class="tb-muted" style="font-size:12.5px;">
              ${(p.history || []).map((h) => `<div>• ${esc(h.by)} — ${esc(h.note)} (${formatDate(h.at, true)})</div>`).join('') || 'কোনো পূর্ববর্তী সংস্করণ নেই'}
            </div>
          </div>
        </div>

        <div class="tb-col-8 tb-stack">
          <form id="tb-page-edit-form" class="tb-card tb-stack">
            <!-- @csrf -->
            <div class="tb-between">
              <h2 class="tb-card-title">${esc(p.title)}</h2>
              <a href="../${esc(p.slug)}.html" target="_blank" rel="noopener" class="tb-btn tb-btn--outline tb-btn--sm">সাইটে দেখুন ${ic('external-link', 'tb-ic--sm')}</a>
            </div>

            <div class="tb-form-row">
              ${renderInput({ label: 'শিরোনাম', name: 'title', value: p.title, required: true })}
              ${renderInput({ label: 'URL স্লাগ', name: 'slug', value: p.slug })}
            </div>

            ${p.type === 'faq' ? `
              <div>
                <div class="tb-between" style="margin-bottom:8px;">
                  <strong>প্রশ্ন–উত্তর তালিকা (ড্র্যাগ করে ক্রম সাজান)</strong>
                  <button type="button" class="tb-btn tb-btn--outline tb-btn--sm" id="tb-faq-add">${ic('plus', 'tb-ic--sm')} প্রশ্ন যোগ</button>
                </div>
                <div class="tb-sortable" id="tb-faq-list">
                  ${(p.faqs || []).map((fq) => `
                    <div class="tb-card tb-card--compact tb-stack" data-sort-item data-faq-row style="gap:8px;">
                      <div class="tb-between">
                        <span class="tb-drag-handle">${ic('grip-vertical', 'tb-ic--sm')}</span>
                        <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-rm-faq>${ic('trash-2', 'tb-ic--sm')}</button>
                      </div>
                      <input type="text" class="tb-input" data-faq-q value="${esc(fq.q)}" placeholder="প্রশ্ন">
                      <textarea class="tb-textarea" rows="2" data-faq-a placeholder="উত্তর">${esc(fq.a)}</textarea>
                    </div>`).join('')}
                </div>
              </div>
            ` : p.type === 'contact' ? `
              <div class="tb-form-row">
                ${renderInput({ label: 'ঠিকানা', name: 'c_addr', value: p.contact?.address || '' })}
                ${renderInput({ label: 'ফোন', name: 'c_phone', value: p.contact?.phone || '' })}
              </div>
              <div class="tb-form-row">
                ${renderInput({ label: 'খোলার সময়', name: 'c_hours', value: p.contact?.hours || '' })}
                ${renderInput({ label: 'গুগল ম্যাপ লিংক', name: 'c_map', value: p.contact?.map_url || '' })}
              </div>
              ${renderRichText({ label: 'পেজ বিবরণ', name: 'content', value: p.content })}
            ` : renderRichText({ label: 'পেজের বিষয়বস্তু', name: 'content', value: p.content })}

            <div class="tb-form-row">
              ${renderInput({ label: 'SEO মেটা টাইটেল', name: 'seo_title', value: p.seo?.title || '' })}
              ${renderInput({ label: 'SEO মেটা বিবরণ', name: 'seo_desc', value: p.seo?.description || '' })}
            </div>

            <div class="tb-between">
              ${renderToggle({ label: 'প্রকাশিত অবস্থায় রাখুন', name: 'published', checked: p.published })}
              ${renderButton({ label: 'সংরক্ষণ করুন', variant: 'primary', icon: 'save', type: 'submit' })}
            </div>
          </form>

          <div class="tb-card tb-stack">
            <h3 class="tb-card-title" style="font-size:16px;">লাইভ প্রিভিউ</h3>
            <div class="tb-preview-box">
              <h2 class="tb-sec-title" style="margin-bottom:12px;">${esc(p.title)}</h2>
              <div>${p.type === 'faq'
                ? (p.faqs || []).map((f) => `<p><strong>• ${esc(f.q)}</strong><br><span class="tb-muted">${esc(f.a)}</span></p>`).join('')
                : sanitizeHtml(p.content)}</div>
            </div>
          </div>
        </div>
      </div>`;

    const formEl = bodyEl.querySelector('#tb-page-edit-form');
    bindFormWidgets(formEl);
    if (window.Sortable && formEl.querySelector('#tb-faq-list')) {
      window.Sortable.create(formEl.querySelector('#tb-faq-list'));
    }

    formEl.querySelector('#tb-faq-add')?.addEventListener('click', () => {
      const div = document.createElement('div');
      div.className = 'tb-card tb-card--compact tb-stack';
      div.dataset.sortItem = '';
      div.dataset.faqRow = '';
      div.setAttribute('draggable', 'true');
      div.innerHTML = `<div class="tb-between"><span class="tb-drag-handle">${ic('grip-vertical', 'tb-ic--sm')}</span>
        <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-rm-faq>${ic('trash-2', 'tb-ic--sm')}</button></div>
        <input type="text" class="tb-input" data-faq-q placeholder="নতুন প্রশ্ন">
        <textarea class="tb-textarea" rows="2" data-faq-a placeholder="উত্তর"></textarea>`;
      formEl.querySelector('#tb-faq-list').appendChild(div);
    });

    formEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-rm-faq]')) e.target.closest('[data-faq-row]')?.remove();
    });

    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      const updated = {
        title: formEl.querySelector('[name="title"]').value.trim(),
        slug: formEl.querySelector('[name="slug"]').value.trim(),
        published: formEl.querySelector('[name="published"]').checked,
        seo: {
          title: formEl.querySelector('[name="seo_title"]').value,
          description: formEl.querySelector('[name="seo_desc"]').value,
        },
        history: [{ by: 'তানভীর আহমেদ', at: new Date().toISOString(), note: 'পেজ হালনাগাদ' }, ...(p.history || [])],
      };
      if (p.type === 'faq') {
        updated.faqs = [...formEl.querySelectorAll('[data-faq-row]')].map((el, i) => ({
          id: i + 1,
          q: el.querySelector('[data-faq-q]').value.trim(),
          a: el.querySelector('[data-faq-a]').value.trim(),
        })).filter((x) => x.q);
      } else {
        updated.content = formEl.querySelector('[name="content"]').value;
      }
      if (p.type === 'contact') {
        updated.contact = {
          address: formEl.querySelector('[name="c_addr"]').value,
          phone: formEl.querySelector('[name="c_phone"]').value,
          hours: formEl.querySelector('[name="c_hours"]').value,
          map_url: formEl.querySelector('[name="c_map"]').value,
        };
      }
      await api.update('pages', p.id, updated);
      pages = await api.list('pages');
      showToast(`"${updated.title}" পেজ সংরক্ষিত হয়েছে`);
      render();
    });
  }

  bodyEl.addEventListener('click', (e) => {
    const sel = e.target.closest('[data-select-page]');
    if (sel) {
      selectedId = sel.dataset.selectPage;
      render();
    }
  });

  render();
}

/* সার্চ সেটিংস ও ট্রেন্ড (অধ্যায় ১০.১৬) */

import { api } from '../core/api.js';
import { ic } from '../core/icons.js';
import { esc, bn } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderBadge } from '../components/card.js';
import { renderPageHeader } from '../components/misc.js';
import { renderInput, renderToggle, bindFormWidgets } from '../components/form.js';
import { showToast } from '../components/toast.js';

export async function mountSearchSettings(root) {
  let settings = await api.list('settings');
  let searchCfg = settings.search_settings || { popular_keywords: [], suggest_max: 6, synonyms: [], searchable: { products: true, categories: true, brands: true } };

  root.querySelector('#tb-search-head').innerHTML = renderPageHeader({
    title: 'সার্চ ব্যবস্থাপনা',
    subtitle: 'জনপ্রিয় কীওয়ার্ড, সাজেশন, প্রতিশব্দ ও সার্চ ট্রেন্ড',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'সার্চ' }],
  });

  const bodyEl = root.querySelector('#tb-search-body');

  function render() {
    const keywords = searchCfg.popular_keywords || [];
    const synonyms = searchCfg.synonyms || [];

    bodyEl.innerHTML = `
      <div class="tb-card tb-card--compact" style="background:var(--info-bg);border-color:var(--info);font-size:13px;">
        ${ic('info', 'tb-ic--sm')} <strong>সংযোগ নোট:</strong> বিদ্যমান <code class="tb-mono">assets/js/search.js</code>-এর সাজেশন ড্রপডাউন ও স্ক্রল-কোল্যাপস অবিকৃত রাখা হয়েছে; ড্যাশবোর্ড এখানে সেই কনফিগ ডেটা সরবরাহ করে।
      </div>

      <div class="tb-grid">
        <div class="tb-col-8 tb-stack">
          <div class="tb-card tb-stack">
            <div class="tb-between">
              <h2 class="tb-card-title">জনপ্রিয় কীওয়ার্ড (ড্র্যাগ করে ক্রম বদলান)</h2>
              <div class="tb-row">
                <input type="text" id="tb-kw-in" class="tb-input" placeholder="নতুন কীওয়ার্ড…" style="width:180px;min-height:38px;">
                ${renderButton({ label: 'যোগ', variant: 'primary', size: 'sm', id: 'tb-kw-add' })}
              </div>
            </div>
            <div class="tb-sortable" id="tb-kw-list">
              ${keywords.map((kw, i) => `
                <div class="tb-sort-item" data-sort-item data-kw="${esc(kw)}">
                  <div class="tb-row">
                    <span class="tb-drag-handle">${ic('grip-vertical', 'tb-ic--sm')}</span>
                    <strong>${esc(kw)}</strong>
                  </div>
                  <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-rm-kw="${i}" aria-label="মুছুন">${ic('trash-2', 'tb-ic--sm')}</button>
                </div>`).join('')}
            </div>
          </div>

          <div class="tb-card tb-stack">
            <div class="tb-between">
              <h2 class="tb-card-title">প্রতিশব্দ জোড়া (যেমন: ঘি ↔ গাওয়া ঘি)</h2>
              <button type="button" class="tb-btn tb-btn--outline tb-btn--sm" id="tb-syn-add">${ic('plus', 'tb-ic--sm')} জোড়া যোগ</button>
            </div>
            <div class="tb-stack" style="gap:8px;" id="tb-syn-list">
              ${synonyms.map((s, i) => `
                <div class="tb-form-row" style="align-items:center;" data-syn-row="${i}">
                  <input type="text" class="tb-input" data-syn-a value="${esc(s.a)}" placeholder="শব্দ ১">
                  <div class="tb-row" style="flex-wrap:nowrap;">
                    <input type="text" class="tb-input" data-syn-b value="${esc(s.b)}" placeholder="প্রতিশব্দ ২">
                    <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-rm-syn="${i}">${ic('trash-2', 'tb-ic--sm')}</button>
                  </div>
                </div>`).join('')}
            </div>
          </div>
        </div>

        <div class="tb-col-4 tb-stack">
          <div class="tb-card tb-stack">
            <h3 class="tb-card-title">সাজেশন ও সার্চযোগ্য অংশ</h3>
            ${renderInput({ label: 'সাজেশন ড্রপডাউনে সর্বোচ্চ সংখ্যা', name: 'suggest_max', type: 'number', value: searchCfg.suggest_max || 6 })}
            ${renderToggle({ label: 'পণ্য সার্চযোগ্য', name: 's_prod', checked: searchCfg.searchable?.products !== false })}
            ${renderToggle({ label: 'ক্যাটাগরি সার্চযোগ্য', name: 's_cat', checked: searchCfg.searchable?.categories !== false })}
            ${renderToggle({ label: 'ব্র্যান্ড সার্চযোগ্য', name: 's_brand', checked: searchCfg.searchable?.brands !== false })}
            ${renderButton({ label: 'সেটিংস সংরক্ষণ', variant: 'primary', icon: 'save', full: true, id: 'tb-search-save' })}
          </div>

          <div class="tb-card tb-stack">
            <h3 class="tb-card-title">সাম্প্রতিক সার্চ ট্রেন্ড</h3>
            <div>
              <div class="tb-muted" style="font-size:12px;margin-bottom:6px;">শীর্ষ অনুসন্ধান শব্দ</div>
              <div class="tb-row">
                ${renderBadge('গাওয়া ঘি (১৪২)', 'ok')}
                ${renderBadge('খেজুর গুড় (৯৮)', 'ok')}
                ${renderBadge('সাহিওয়াল (৬৪)', 'info')}
              </div>
            </div>
            <div>
              <div class="tb-muted" style="font-size:12px;margin-bottom:6px;">ফলাফল-শূন্য শব্দ (নতুন পণ্য যোগের সুযোগ)</div>
              <div class="tb-row">
                ${renderBadge('মধু (২৮)', 'warn')}
                ${renderBadge('সরিষার তেল (১৯)', 'warn')}
              </div>
            </div>
          </div>
        </div>
      </div>`;

    bindFormWidgets(bodyEl);
    if (window.Sortable && bodyEl.querySelector('#tb-kw-list')) {
      window.Sortable.create(bodyEl.querySelector('#tb-kw-list'));
    }
  }

  bodyEl.addEventListener('click', async (e) => {
    if (e.target.closest('#tb-kw-add')) {
      const val = bodyEl.querySelector('#tb-kw-in').value.trim();
      if (!val) return;
      searchCfg = { ...searchCfg, popular_keywords: [...searchCfg.popular_keywords, val] };
      render();
      return;
    }
    const rmKw = e.target.closest('[data-rm-kw]');
    if (rmKw) {
      const idx = Number(rmKw.dataset.rmKw);
      searchCfg = { ...searchCfg, popular_keywords: searchCfg.popular_keywords.filter((_, i) => i !== idx) };
      render();
      return;
    }
    if (e.target.closest('#tb-syn-add')) {
      searchCfg = { ...searchCfg, synonyms: [...searchCfg.synonyms, { a: '', b: '' }] };
      render();
      return;
    }
    const rmSyn = e.target.closest('[data-rm-syn]');
    if (rmSyn) {
      const idx = Number(rmSyn.dataset.rmSyn);
      searchCfg = { ...searchCfg, synonyms: searchCfg.synonyms.filter((_, i) => i !== idx) };
      render();
      return;
    }
    if (e.target.closest('#tb-search-save')) {
      const keywords = [...bodyEl.querySelectorAll('#tb-kw-list [data-kw]')].map((el) => el.dataset.kw);
      const synonyms = [...bodyEl.querySelectorAll('[data-syn-row]')].map((row) => ({
        a: row.querySelector('[data-syn-a]').value.trim(),
        b: row.querySelector('[data-syn-b]').value.trim(),
      })).filter((s) => s.a && s.b);
      searchCfg = {
        popular_keywords: keywords,
        synonyms,
        suggest_max: Number(bodyEl.querySelector('[name="suggest_max"]').value || 6),
        searchable: {
          products: bodyEl.querySelector('[name="s_prod"]').checked,
          categories: bodyEl.querySelector('[name="s_cat"]').checked,
          brands: bodyEl.querySelector('[name="s_brand"]').checked,
        },
      };
      await api.replaceAll('settings', { ...settings, search_settings: searchCfg });
      showToast(`সার্চ সেটিংস (${bn(keywords.length)}টি কীওয়ার্ড) সংরক্ষিত হয়েছে`);
    }
  });

  render();
}

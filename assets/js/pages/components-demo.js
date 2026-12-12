/* কম্পোনেন্ট লাইব্রেরি ডেমো পেজ কন্ট্রোলার */

import { tk, bn } from '../core/format.js';
import { renderButton, renderIconButton, renderActionMenu, bindActionMenus } from '../components/button.js';
import { renderStatCard, renderMiniStat, renderStatusBadge, renderProgressBar, renderAvatar, renderKeyValueList, renderTimeline } from '../components/card.js';
import { renderFormSection, renderFormRow, renderInput, renderNumberInput, renderSelect, renderToggle, renderTagInput, renderSlugInput, renderColorPicker, renderRichText, bindFormWidgets } from '../components/form.js';
import { renderImageUploader, renderGalleryUploader, bindUploaders } from '../components/uploader.js';
import { mountDataTable } from '../components/data-table.js';
import { renderChart } from '../components/chart.js';
import { openOverlay, openConfirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { renderPageHeader, renderTabs, bindTabs, renderStepper, renderSortableList, renderCalendar } from '../components/misc.js';

export async function mountComponentsDemo(root) {
  root.querySelector('#tb-demo-header').innerHTML = renderPageHeader({
    title: 'কম্পোনেন্ট লাইব্রেরি',
    subtitle: 'তাইয়্যিব বাজার অ্যাডমিন ড্যাশবোর্ডের সকল পুনর্ব্যবহারযোগ্য UI কম্পোনেন্ট',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'কম্পোনেন্ট গাইড' }],
    actionsHtml: renderButton({ label: 'Toast দেখুন', variant: 'primary', icon: 'bell', id: 'demo-toast-btn' }),
  });

  root.querySelector('#demo-toast-btn')?.addEventListener('click', () => {
    showToast('পরিবর্তন সফলভাবে সংরক্ষিত হয়েছে!', {
      type: 'ok',
      undoLabel: 'পূর্বাবস্থা',
      onUndo: () => showToast('পূর্বাবস্থায় ফিরিয়ে আনা হয়েছে', { type: 'warn' }),
    });
  });

  const tabsEl = root.querySelector('#tb-demo-tabs');
  tabsEl.innerHTML = renderTabs({
    activeId: 'all',
    tabs: [
      { id: 'all', label: 'সব কম্পোনেন্ট', count: 25 },
      { id: 'actions', label: 'বাটন ও অ্যাকশন' },
      { id: 'data', label: 'কার্ড ও টেবিল' },
      { id: 'forms', label: 'ফর্ম ও আপলোড' },
      { id: 'overlays', label: 'ওভারলে ও চার্ট' },
    ],
  });
  bindTabs(tabsEl, (tabId) => {
    root.querySelectorAll('[data-demo-sec]').forEach((sec) => {
      if (tabId === 'all') {
        sec.classList.remove('tb-hidden');
      } else if (tabId === 'data') {
        sec.classList.toggle('tb-hidden', !['data', 'table'].includes(sec.dataset.demoSec));
      } else if (tabId === 'overlays') {
        sec.classList.toggle('tb-hidden', !['overlays', 'charts'].includes(sec.dataset.demoSec));
      } else {
        sec.classList.toggle('tb-hidden', sec.dataset.demoSec !== tabId);
      }
    });
  });

  // বাটনসমূহ
  root.querySelector('#demo-buttons').innerHTML = [
    renderButton({ label: 'নতুন পণ্য যোগ করুন', variant: 'primary', icon: 'plus' }),
    renderButton({ label: 'সংরক্ষণ', variant: 'dark', icon: 'save' }),
    renderButton({ label: 'আউটলাইন বাটন', variant: 'outline', icon: 'filter' }),
    renderButton({ label: 'সোনালি আউটলাইন', variant: 'outline-gold', icon: 'download' }),
    renderButton({ label: 'ঘোস্ট', variant: 'ghost', icon: 'eye' }),
    renderButton({ label: 'মুছে ফেলুন', variant: 'danger', icon: 'trash-2' }),
    renderButton({ label: 'লোডিং হচ্ছে', variant: 'dark', loading: true }),
    renderIconButton({ icon: 'pencil', ariaLabel: 'সম্পাদনা' }),
    renderActionMenu({
      id: 'demo-menu',
      items: [
        { action: 'view', label: 'বিস্তারিত দেখুন', icon: 'eye' },
        { action: 'del', label: 'মুছুন', icon: 'trash-2', danger: true },
      ],
    }),
  ].join('');
  bindActionMenus(root.querySelector('#demo-buttons'), (act) => showToast(`অ্যাকশন: ${act}`));

  // স্ট্যাট ও ব্যাজ
  root.querySelector('#demo-stats').innerHTML = [
    renderStatCard({ label: 'মোট আয়', value: tk(485600), icon: 'trending-up', tone: 'ok', trend: 14.5, sub: 'গত ৩০ দিন' }),
    renderStatCard({ label: 'মোট অর্ডার', value: bn(342), icon: 'clipboard-list', tone: 'gold', trend: 8.2, sub: 'সক্রিয়' }),
    renderMiniStat({ label: 'কম স্টক পণ্য', value: bn(5), icon: 'alert-triangle', alertDot: true }),
    renderMiniStat({ label: 'পেন্ডিং অর্ডার', value: bn(12), icon: 'clock' }),
  ].join('');

  root.querySelector('#demo-badges').innerHTML = [
    renderStatusBadge('active'),
    renderStatusBadge('pending'),
    renderStatusBadge('processing'),
    renderStatusBadge('cancelled'),
    renderStatusBadge('draft'),
    renderAvatar({ name: 'আব্দুর রহমান' }),
    `<div style="width:140px;">${renderProgressBar({ value: 68, max: 100, tone: 'ok' })}</div>`,
  ].join('');

  root.querySelector('#demo-timeline').innerHTML = renderTimeline([
    { title: 'অর্ডার গৃহীত', meta: '৩০ নভেম্বর, ১০:১০', state: 'done' },
    { title: 'নিশ্চিত', meta: '৩০ নভেম্বর, ১০:৩০', state: 'done' },
    { title: 'প্যাকিং চলছে', meta: 'চলমান ধাপ', state: 'current' },
    { title: 'কুরিয়ারে হস্তান্তর', meta: 'অপেক্ষমাণ', state: 'pending' },
  ]);

  root.querySelector('#demo-kv').innerHTML = renderKeyValueList([
    ['অর্ডার নম্বর', '<strong class="tb-mono">#TB-10025</strong>'],
    ['গ্রাহক', 'আব্দুর রহমান'],
    ['পেমেন্ট', 'বিকাশ (যাচাইকৃত)'],
    ['মোট মূল্য', `<strong>${tk(2270)}</strong>`],
  ]);

  // DataTable ডেমো
  mountDataTable(root.querySelector('#demo-table'), {
    columns: [
      { key: 'name', label: 'পণ্যের নাম', sortable: true },
      { key: 'sku', label: 'SKU', sortable: true },
      { key: 'price', label: 'দাম', sortable: true, render: (r) => tk(r.price) },
      { key: 'status', label: 'স্ট্যাটাস', render: (r) => renderStatusBadge(r.status) },
    ],
    rows: [
      { id: 1, name: 'খাঁটি গাওয়া ঘি ৫০০ গ্রাম', sku: 'TA-GHEE-500', price: 1250, status: 'active' },
      { id: 2, name: 'খেজুর গুড় (পাটালি) ১ কেজি', sku: 'TA-GUR-1KG', price: 480, status: 'active' },
      { id: 3, name: 'সাহিওয়াল ক্রস ষাঁড়', sku: 'WS-COW-101', price: 85000, status: 'pending' },
      { id: 4, name: 'দেশি মুরগির ডিম (১ ডজন)', sku: 'TA-EGG-12', price: 150, status: 'out_of_stock' },
    ],
    filters: [
      {
        key: 'status',
        label: 'স্ট্যাটাস',
        options: [
          { value: 'active', label: 'সক্রিয়' },
          { value: 'pending', label: 'পেন্ডিং' },
          { value: 'out_of_stock', label: 'স্টক শেষ' },
        ],
      },
    ],
    onRowAction: (act, id) => showToast(`সারি #${id} — অ্যাকশন: ${act}`),
    onBulkAction: (act, ids) => showToast(`${bn(ids.length)}টি সারিতে "${act}" প্রয়োগ হয়েছে`),
  });

  // ফর্ম ও আপলোডার
  root.querySelector('#demo-form').innerHTML = renderFormSection({
    title: 'নমুনা ফর্ম কম্পোনেন্ট',
    description: 'বাংলা নাম থেকে স্বয়ংক্রিয় স্লাগ, টাকা ইনপুট ও ট্যাগ ইনপুট',
    bodyHtml: [
      renderInput({ label: 'পণ্যের নাম', name: 'demo_name', placeholder: 'যেমন: খাঁটি গাওয়া ঘি', required: true }),
      renderSlugInput({ label: 'স্লাগ', name: 'demo_slug', sourceSelector: '[name="demo_name"]' }),
      renderFormRow([
        renderNumberInput({ label: 'দাম', name: 'demo_price', value: '1250', required: true }),
        renderSelect({ label: 'ব্র্যান্ড', name: 'demo_brand', options: [{ value: 'agro', label: 'তাইয়্যিব এগ্রো' }, { value: 'noor', label: 'নূর লিবাস' }] }),
      ]),
      renderTagInput({ label: 'ট্যাগসমূহ', name: 'demo_tags', tags: ['ঘি', 'খাঁটি'] }),
      renderColorPicker({ label: 'ব্র্যান্ড রং', name: 'demo_color', value: '#14573a' }),
      renderToggle({ label: 'সক্রিয় অবস্থায় প্রকাশ করুন', name: 'demo_active', checked: true }),
      renderRichText({ label: 'বিস্তারিত বিবরণ', name: 'demo_desc', value: '<p>তাজা ও বিশুদ্ধ পণ্য।</p>' }),
    ].join(''),
  });
  bindFormWidgets(root.querySelector('#demo-form'));

  root.querySelector('#demo-uploaders').innerHTML = renderFormSection({
    title: 'ছবি ও গ্যালারি আপলোডার',
    bodyHtml: [
      renderImageUploader({ label: 'একক ছবি', name: 'demo_thumb', value: 'assets/img/products/ghee.jpg' }),
      renderGalleryUploader({
        label: 'পণ্যের গ্যালারি',
        name: 'demo_gallery',
        images: [
          { url: 'assets/img/products/ghee.jpg', is_main: true },
          { url: 'assets/img/products/jaggery.jpg', is_main: false },
          { url: 'assets/img/products/dates.jpg', is_main: false },
        ],
      }),
    ].join(''),
  });
  bindUploaders(root.querySelector('#demo-uploaders'));

  // চার্ট
  renderChart(root.querySelector('#demo-chart-line'), {
    type: 'area',
    labels: ['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র'],
    datasets: [{ label: 'বিক্রয় (৳)', data: [18500, 24200, 19800, 31400, 28900, 36500, 42100] }],
  });
  renderChart(root.querySelector('#demo-chart-donut'), {
    type: 'doughnut',
    labels: ['তাইয়্যিব এগ্রো', 'খাতা-কলম', 'নূর লিবাস', 'তাইয়্যিব টেক'],
    datasets: [{ data: [58, 18, 16, 8] }],
  });

  // ওভারলে ও অন্যান্য
  root.querySelector('#demo-overlays').innerHTML = [
    renderButton({ label: 'Modal খুলুন', variant: 'outline', id: 'demo-open-modal' }),
    renderButton({ label: 'Drawer খুলুন', variant: 'outline', id: 'demo-open-drawer' }),
    renderButton({ label: 'ConfirmDialog দেখুন', variant: 'danger-outline', id: 'demo-open-confirm' }),
  ].join('');

  root.querySelector('#demo-open-modal')?.addEventListener('click', () => {
    openOverlay({
      title: 'নমুনা মোডাল',
      bodyHtml: '<p>এটি ফোকাস ট্র্যাপ ও ESC সমর্থিত একটি মোডাল উইন্ডো।</p>',
      footerHtml: renderButton({ label: 'বন্ধ করুন', variant: 'primary', attrs: 'data-close-overlay' }),
    });
  });
  root.querySelector('#demo-open-drawer')?.addEventListener('click', () => {
    openOverlay({
      title: 'ডান পাশের ড্রয়ার',
      mode: 'drawer',
      bodyHtml: '<p>দ্রুত সম্পাদনা বা কাস্টমাইজেশনের জন্য ড্রয়ার ব্যবহার হয়।</p>',
      footerHtml: renderButton({ label: 'ঠিক আছে', variant: 'dark', attrs: 'data-close-overlay' }),
    });
  });
  root.querySelector('#demo-open-confirm')?.addEventListener('click', () => {
    openConfirmDialog({
      title: 'পণ্য মুছবেন?',
      message: 'এই পণ্যটি মুছে ফেললে আর ফেরানো যাবে না।',
      typeToConfirm: 'DELETE',
      onConfirm: () => showToast('নিশ্চিতকরণ সফল হয়েছে', { type: 'err' }),
    });
  });

  root.querySelector('#demo-stepper').innerHTML = renderStepper({
    steps: ['ধরন বাছাই', 'মূল্য ও কোড', 'সময়সূচি', 'প্রযোজ্যতা', 'প্রকাশ'],
    current: 2,
  });

  root.querySelector('#demo-sortable').innerHTML = renderSortableList({
    id: 'demo-sort-items',
    items: [
      { id: 1, label: 'হিরো স্লাইডার', rightHtml: renderStatusBadge('active') },
      { id: 2, label: 'ক্যাটাগরি গ্রিড', rightHtml: renderStatusBadge('active') },
      { id: 3, label: 'আমাদের ব্র্যান্ড', rightHtml: renderStatusBadge('active') },
    ],
  });
  if (window.Sortable) {
    window.Sortable.create(root.querySelector('#demo-sort-items'));
  }

  root.querySelector('#demo-calendar').innerHTML = renderCalendar({
    monthLabel: 'নভেম্বর ২০২৬',
    daysCount: 30,
    events: { 1: 'স্বাগতম অফার', 15: 'শীতকালীন ক্যাম্পেইন', 25: 'পাইকারি মেলা' },
  });
}

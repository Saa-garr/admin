/* মেসেজ ইনবক্স (অধ্যায় ১০.২১ — ৩-প্যান ইমেইল ক্লায়েন্ট লেআউট) */

import { api } from '../core/api.js';
import { store } from '../core/store.js';
import { ic } from '../core/icons.js';
import { esc, bn, formatDate } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderBadge } from '../components/card.js';
import { renderPageHeader } from '../components/misc.js';
import { openConfirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export async function mountMessages(root) {
  let messages = await api.list('messages');
  let filter = 'all';
  let search = '';
  let selectedId = messages[0]?.id || null;

  root.querySelector('#tb-msg-head').innerHTML = renderPageHeader({
    title: 'মেসেজ ইনবক্স',
    subtitle: 'গ্রাহকের বার্তা, অনুসন্ধান ও ইমেইল/WhatsApp উত্তর',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'মেসেজ' }],
    actionsHtml: `<a href="#/settings" class="tb-btn tb-btn--outline tb-btn--sm">${ic('settings-2', 'tb-ic--sm')} যোগাযোগ তথ্য সেটিংস</a>`,
  });

  const bodyEl = root.querySelector('#tb-msg-body');

  function render() {
    let list = [...messages];
    if (filter === 'unread') list = list.filter((m) => !m.read);
    if (filter === 'read') list = list.filter((m) => m.read);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((m) => `${m.name} ${m.subject} ${m.body}`.toLowerCase().includes(q));
    }

    const active = messages.find((m) => m.id === selectedId) || list[0] || null;
    const unreadCount = messages.filter((m) => !m.read).length;

    bodyEl.innerHTML = `
      <div class="tb-grid">
        <!-- ফিল্টার + তালিকা -->
        <div class="tb-col-4">
          <div class="tb-card tb-stack" style="gap:12px;">
            <div class="tb-row">
              <button type="button" class="tb-btn tb-btn--sm ${filter === 'all' ? 'tb-btn--dark' : 'tb-btn--outline'}" data-mfilter="all">সব (${bn(messages.length)})</button>
              <button type="button" class="tb-btn tb-btn--sm ${filter === 'unread' ? 'tb-btn--dark' : 'tb-btn--outline'}" data-mfilter="unread">অপঠিত (${bn(unreadCount)})</button>
              <button type="button" class="tb-btn tb-btn--sm ${filter === 'read' ? 'tb-btn--dark' : 'tb-btn--outline'}" data-mfilter="read">পঠিত</button>
            </div>
            <input type="search" id="tb-msg-search" class="tb-input" value="${esc(search)}" placeholder="বার্তা খুঁজুন…" style="min-height:40px;">
            <div class="tb-stack" style="gap:6px;max-height:460px;overflow-y:auto;">
              ${list.map((m) => `
                <button type="button" class="tb-pop-item" data-msel="${m.id}"
                        style="align-items:flex-start;border:1px solid ${m.id === active?.id ? 'var(--gold)' : 'var(--bd)'};${m.id === active?.id ? 'background:var(--warn-bg);' : ''}">
                  <span style="width:9px;height:9px;border-radius:999px;margin-top:6px;flex-shrink:0;background:${m.read ? 'transparent' : 'var(--info)'};"></span>
                  <div style="min-width:0;flex:1;">
                    <div class="tb-between">
                      <span style="font-weight:${m.read ? '500' : '700'};">${esc(m.name)}</span>
                      <span class="tb-muted" style="font-size:11px;">${formatDate(m.created_at)}</span>
                    </div>
                    <div style="font-size:13px;font-weight:${m.read ? '400' : '600'};">${esc(m.subject)}</div>
                    <div class="tb-muted tb-clamp-2" style="font-size:12px;">${esc(m.body)}</div>
                  </div>
                </button>`).join('') || '<p class="tb-muted">কোনো মেসেজ নেই</p>'}
            </div>
          </div>
        </div>

        <!-- বিস্তারিত ও উত্তর -->
        <div class="tb-col-8">
          ${active ? `
            <div class="tb-card tb-stack">
              <div class="tb-between" style="border-bottom:1px solid var(--bd);padding-bottom:12px;">
                <div>
                  <h2 style="font-size:18px;">${esc(active.subject)}</h2>
                  <div class="tb-muted" style="font-size:13px;">
                    <strong>${esc(active.name)}</strong> · ${esc(active.phone)} · ${esc(active.email)} · ${formatDate(active.created_at, true)}
                  </div>
                </div>
                <div class="tb-row" style="gap:6px;">
                  ${renderBadge(active.channel === 'whatsapp' ? 'WhatsApp' : 'ইমেইল', 'info')}
                  <button type="button" class="tb-btn tb-btn--outline tb-btn--sm" data-mtog-read="${active.id}">
                    ${active.read ? 'অপঠিত করুন' : 'পঠিত করুন'}
                  </button>
                  <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-mdel="${active.id}" aria-label="মুছুন">${ic('trash-2', 'tb-ic--sm')}</button>
                </div>
              </div>

              <div style="padding:14px;background:var(--surface-2);border-radius:var(--r-md);font-size:14.5px;">
                ${esc(active.body)}
              </div>

              ${(active.replies || []).length ? `
                <div class="tb-stack" style="gap:8px;">
                  <strong style="font-size:13px;">পূর্ববর্তী উত্তর</strong>
                  ${active.replies.map((rp) => `
                    <div style="padding:10px 14px;background:var(--ok-bg);border-radius:var(--r-md);font-size:13.5px;">
                      <div><strong>${esc(rp.by)}</strong> <span class="tb-muted">· ${formatDate(rp.at, true)}</span></div>
                      <div>${esc(rp.text)}</div>
                    </div>`).join('')}
                </div>
              ` : ''}

              <form id="tb-msg-reply-form" class="tb-stack" style="border-top:1px solid var(--bd);padding-top:12px;">
                <!-- @csrf -->
                <div class="tb-between">
                  <strong style="font-size:14px;">উত্তর লিখুন</strong>
                  <select name="reply_via" class="tb-select" style="width:auto;min-height:36px;">
                    <option value="email">ইমেইলে উত্তর</option>
                    <option value="whatsapp">WhatsApp-এ পাঠান</option>
                  </select>
                </div>
                <textarea name="reply_text" class="tb-textarea" rows="3" placeholder="গ্রাহকের জন্য উত্তর লিখুন…" required></textarea>
                <div class="tb-row" style="justify-content:flex-end;">
                  ${renderButton({ label: 'উত্তর পাঠান', variant: 'primary', icon: 'send', type: 'submit' })}
                </div>
              </form>
            </div>
          ` : '<div class="tb-card"><p class="tb-muted">কোনো মেসেজ নির্বাচিত নয়।</p></div>'}
        </div>
      </div>`;

    const sIn = bodyEl.querySelector('#tb-msg-search');
    sIn?.addEventListener('input', (e) => {
      search = e.target.value;
      render();
      const el = bodyEl.querySelector('#tb-msg-search');
      el?.focus();
      el?.setSelectionRange(search.length, search.length);
    });

    bodyEl.querySelector('#tb-msg-reply-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!active) return;
      const text = e.target.querySelector('[name="reply_text"]').value.trim();
      const via = e.target.querySelector('[name="reply_via"]').value;
      if (!text) return;
      const replies = [...(active.replies || []), { by: 'তানভীর আহমেদ', at: new Date().toISOString(), text }];
      await api.update('messages', active.id, { replies, read: true });
      messages = await api.list('messages');
      store.emit('data_changed', 'messages');
      if (via === 'whatsapp') {
        window.open(`https://wa.me/88${active.phone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
      }
      showToast('উত্তর সফলভাবে পাঠানো হয়েছে');
      render();
    });
  }

  bodyEl.addEventListener('click', async (e) => {
    const fBtn = e.target.closest('[data-mfilter]');
    if (fBtn) {
      filter = fBtn.dataset.mfilter;
      render();
      return;
    }
    const sel = e.target.closest('[data-msel]');
    if (sel) {
      selectedId = Number(sel.dataset.msel);
      const m = messages.find((x) => x.id === selectedId);
      if (m && !m.read) {
        await api.update('messages', m.id, { read: true });
        messages = await api.list('messages');
        store.emit('data_changed', 'messages');
      }
      render();
      return;
    }
    const tog = e.target.closest('[data-mtog-read]');
    if (tog) {
      const id = Number(tog.dataset.mtogRead);
      const m = messages.find((x) => x.id === id);
      await api.update('messages', id, { read: !m.read });
      messages = await api.list('messages');
      store.emit('data_changed', 'messages');
      render();
      return;
    }
    const del = e.target.closest('[data-mdel]');
    if (del) {
      const id = Number(del.dataset.mdel);
      openConfirmDialog({
        title: 'মেসেজ মুছবেন?',
        message: 'এই বার্তাটি মুছে ফেললে আর ফেরানো যাবে না।',
        onConfirm: async () => {
          await api.remove('messages', id);
          messages = await api.list('messages');
          selectedId = messages[0]?.id || null;
          store.emit('data_changed', 'messages');
          showToast('মেসেজ মুছে ফেলা হয়েছে', { type: 'err' });
          render();
        },
      });
    }
  });

  render();
}

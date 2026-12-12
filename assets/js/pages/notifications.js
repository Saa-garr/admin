/* নোটিফিকেশন, অ্যাডমিন কার্যলগ, অর্ডার স্ট্যাটাস লগ ও পণ্য ইতিহাস (অধ্যায় ১০.১৯) */

import { api } from '../core/api.js';
import { store } from '../core/store.js';
import { ic } from '../core/icons.js';
import { esc, bn, formatDate } from '../core/format.js';
import { downloadCsv } from '../core/export.js';
import { renderButton } from '../components/button.js';
import { renderBadge } from '../components/card.js';
import { renderPageHeader, renderTabs, bindTabs } from '../components/misc.js';
import { renderInput, renderToggle, bindFormWidgets } from '../components/form.js';
import { showToast } from '../components/toast.js';

const TYPE_META = {
  order: { icon: 'clipboard-list', tone: 'info', label: 'নতুন অর্ডার' },
  stock: { icon: 'alert-triangle', tone: 'err', label: 'কম স্টক' },
  customer: { icon: 'users', tone: 'ok', label: 'নতুন গ্রাহক' },
  message: { icon: 'mail', tone: 'info', label: 'নতুন মেসেজ' },
  payment: { icon: 'credit-card', tone: 'warn', label: 'পেমেন্ট' },
  advance: { icon: 'clock', tone: 'warn', label: 'অগ্রিম লক' },
};

export async function mountNotifications(root) {
  let [notifications, logs] = await Promise.all([api.list('notifications'), api.list('logs')]);
  let activeTab = 'notifs';
  let notifPrefs = store.get('notif_prefs', { order: true, stock: true, message: true, payment: true, advance: true, low_stock_limit: 10 });

  root.querySelector('#tb-notif-head').innerHTML = renderPageHeader({
    title: 'নোটিফিকেশন ও কার্যলগ',
    subtitle: 'সিস্টেম বিজ্ঞপ্তি, অ্যাডমিন কার্যলগ, অর্ডার ও পণ্য পরিবর্তনের ইতিহাস',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'নোটিফিকেশন ও লগ' }],
    actionsHtml: `
      ${renderButton({ label: 'সব পঠিত করুন', variant: 'outline', size: 'sm', id: 'tb-notif-read-all' })}
      ${renderButton({ label: 'লগ CSV এক্সপোর্ট', variant: 'primary', icon: 'download', size: 'sm', id: 'tb-logs-export' })}
    `,
  });

  const bodyEl = root.querySelector('#tb-notif-body');

  function renderLogTable(rows) {
    return `
      <div class="tb-card">
        <div class="tb-dt-scroll">
          <table class="tb-table">
            <thead><tr><th>সময়</th><th>ব্যবহারকারী</th><th>কাজ</th><th>বিষয়বস্তু</th><th>আগে → পরে (Diff)</th><th>IP</th></tr></thead>
            <tbody>
              ${rows.map((l) => `<tr>
                <td>${formatDate(l.created_at, true)}</td>
                <td><strong>${esc(l.user)}</strong></td>
                <td>${renderBadge(l.action, 'info')}</td>
                <td>${esc(l.target)}</td>
                <td><span class="tb-muted">${esc(l.before)}</span> → <strong>${esc(l.after)}</strong></td>
                <td class="tb-mono">${esc(l.ip)}</td>
              </tr>`).join('') || '<tr><td colspan="6" class="tb-muted">কোনো লগ নেই</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function render() {
    const unread = notifications.filter((n) => !n.read).length;

    bodyEl.innerHTML = `
      <div id="tb-notif-tabs"></div>

      ${activeTab === 'notifs' ? `
        <div class="tb-card tb-stack">
          ${notifications.map((n) => {
            const m = TYPE_META[n.type] || TYPE_META.order;
            return `
              <div class="tb-between" style="padding:12px;border:1px solid var(--bd);border-radius:var(--r-md);background:${n.read ? 'var(--surface)' : 'var(--surface-2)'};">
                <div class="tb-row" style="gap:12px;min-width:0;flex:1;">
                  <span class="tb-stat-ic tb-stat-ic--${m.tone}" style="width:40px;height:40px;">${ic(m.icon, 'tb-ic--sm')}</span>
                  <div style="min-width:0;">
                    <div class="tb-row" style="gap:8px;">
                      <strong style="font-size:14px;">${esc(n.title)}</strong>
                      ${renderBadge(m.label, m.tone)}
                      ${!n.read ? renderBadge('অপঠিত', 'info') : ''}
                    </div>
                    <div class="tb-muted" style="font-size:13px;">${esc(n.message)}</div>
                    <div class="tb-muted" style="font-size:11.5px;">${formatDate(n.created_at, true)}</div>
                  </div>
                </div>
                <div class="tb-row">
                  <a href="#${esc(n.route || '/dashboard')}" class="tb-btn tb-btn--outline tb-btn--sm">দেখুন</a>
                  ${!n.read ? `<button type="button" class="tb-btn tb-btn--ghost tb-btn--sm" data-mark-read="${n.id}">পঠিত</button>` : ''}
                </div>
              </div>`;
          }).join('')}
        </div>
      ` : activeTab === 'admin_logs' ? renderLogTable(logs)
        : activeTab === 'order_logs' ? renderLogTable(logs.filter((l) => l.category === 'order'))
        : activeTab === 'product_logs' ? renderLogTable(logs.filter((l) => l.category === 'product' || l.category === 'admin'))
        : `
          <form id="tb-notif-pref-form" class="tb-card tb-stack">
            <!-- @csrf -->
            <h3 class="tb-card-title">নোটিফিকেশন ও কম-স্টক সতর্কতা সেটিং</h3>
            <div class="tb-grid-2">
              ${renderToggle({ label: 'নতুন অর্ডার বিজ্ঞপ্তি', name: 'order', checked: notifPrefs.order })}
              ${renderToggle({ label: 'কম স্টক সতর্কতা', name: 'stock', checked: notifPrefs.stock })}
              ${renderToggle({ label: 'নতুন মেসেজ বিজ্ঞপ্তি', name: 'message', checked: notifPrefs.message })}
              ${renderToggle({ label: 'পেমেন্ট যাচাই বিজ্ঞপ্তি', name: 'payment', checked: notifPrefs.payment })}
              ${renderToggle({ label: 'পাইকারি অগ্রিম লক সতর্কতা', name: 'advance', checked: notifPrefs.advance })}
            </div>
            ${renderInput({ label: 'ডিফল্ট কম-স্টক সতর্কতা সীমা', name: 'low_stock_limit', type: 'number', value: notifPrefs.low_stock_limit || 10 })}
            <div>${renderButton({ label: 'পছন্দ সংরক্ষণ', variant: 'primary', icon: 'save', type: 'submit' })}</div>
          </form>
        `}`;

    const tabsEl = bodyEl.querySelector('#tb-notif-tabs');
    tabsEl.innerHTML = renderTabs({
      activeId: activeTab,
      tabs: [
        { id: 'notifs', label: 'নোটিফিকেশন', count: unread },
        { id: 'admin_logs', label: 'অ্যাডমিন কার্যলগ', count: logs.length },
        { id: 'order_logs', label: 'অর্ডার স্ট্যাটাস লগ', count: logs.filter((l) => l.category === 'order').length },
        { id: 'product_logs', label: 'পণ্য পরিবর্তনের ইতিহাস' },
        { id: 'settings', label: 'সেটিংস' },
      ],
    });
    bindTabs(tabsEl, (id) => { activeTab = id; render(); });

    const pf = bodyEl.querySelector('#tb-notif-pref-form');
    if (pf) {
      bindFormWidgets(pf);
      pf.addEventListener('submit', (e) => {
        e.preventDefault();
        notifPrefs = {
          order: pf.querySelector('[name="order"]').checked,
          stock: pf.querySelector('[name="stock"]').checked,
          message: pf.querySelector('[name="message"]').checked,
          payment: pf.querySelector('[name="payment"]').checked,
          advance: pf.querySelector('[name="advance"]').checked,
          low_stock_limit: Number(pf.querySelector('[name="low_stock_limit"]').value || 10),
        };
        store.set('notif_prefs', notifPrefs);
        showToast('নোটিফিকেশন সেটিংস সংরক্ষিত হয়েছে');
      });
    }
  }

  bodyEl.addEventListener('click', async (e) => {
    const mk = e.target.closest('[data-mark-read]');
    if (mk) {
      await api.update('notifications', Number(mk.dataset.markRead), { read: true });
      notifications = await api.list('notifications');
      store.emit('data_changed', 'notifications');
      render();
    }
  });

  root.querySelector('#tb-notif-read-all')?.addEventListener('click', async () => {
    await Promise.all(notifications.map((n) => api.update('notifications', n.id, { read: true })));
    notifications = await api.list('notifications');
    store.emit('data_changed', 'notifications');
    showToast('সব বিজ্ঞপ্তি পঠিত করা হয়েছে');
    render();
  });

  root.querySelector('#tb-logs-export')?.addEventListener('click', () => {
    downloadCsv(
      'tayyib-activity-logs.csv',
      ['সময়', 'ব্যবহারকারী', 'কাজ', 'বিষয়বস্তু', 'আগে', 'পরে', 'IP'],
      logs.map((l) => [l.created_at, l.user, l.action, l.target, l.before, l.after, l.ip])
    );
    showToast(`মোট ${bn(logs.length)}টি লগ CSV ডাউনলোড হয়েছে`);
  });

  render();
}

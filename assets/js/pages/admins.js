/* অ্যাডমিন, রোল, PermissionMatrix ও সেশন ব্যবস্থাপনা (অধ্যায় ১০.১৭) */

import { api } from '../core/api.js';
import { getCurrentRoleId, setPreviewRole, initPermissions } from '../core/permissions.js';
import { store } from '../core/store.js';
import { ic } from '../core/icons.js';
import { esc, bn, formatDate } from '../core/format.js';
import { renderButton } from '../components/button.js';
import { renderAvatar, renderBadge, renderProgressBar } from '../components/card.js';
import { renderPageHeader, renderTabs, bindTabs, renderPermissionMatrix } from '../components/misc.js';
import { renderInput, renderSelect, renderToggle, bindFormWidgets } from '../components/form.js';
import { openOverlay, openConfirmDialog } from '../components/modal.js';
import { showToast } from '../components/toast.js';

const PERM_SECTIONS = [
  { id: 'products', label: 'পণ্য ও ইনভেন্টরি' },
  { id: 'orders', label: 'অর্ডার ও পেমেন্ট' },
  { id: 'customers', label: 'গ্রাহক' },
  { id: 'coupons', label: 'কুপন' },
  { id: 'content', label: 'ওয়েবসাইট কনটেন্ট' },
  { id: 'settings', label: 'সেটিংস ও স্টোর' },
  { id: 'reports', label: 'রিপোর্ট ও অ্যানালিটিক্স' },
  { id: 'admins', label: 'অ্যাডমিন ও রোল' },
];

const PERM_ACTIONS = [
  { id: 'view', label: 'দেখা' },
  { id: 'create', label: 'তৈরি' },
  { id: 'edit', label: 'সম্পাদনা' },
  { id: 'delete', label: 'মোছা' },
  { id: 'export', label: 'এক্সপোর্ট' },
];

export async function mountAdmins(root) {
  let [adminData, roles] = await Promise.all([api.list('admins'), api.list('roles')]);
  let activeTab = 'admins';
  let selectedRoleId = roles[0]?.id || 'super_admin';

  root.querySelector('#tb-admins-head').innerHTML = renderPageHeader({
    title: 'অ্যাডমিন ও রোল',
    subtitle: 'অ্যাডমিন অ্যাকাউন্ট, ভূমিকাভিত্তিক অনুমতি ম্যাট্রিক্স ও সক্রিয় সেশন',
    breadcrumbs: [{ label: 'ড্যাশবোর্ড', href: '#/dashboard' }, { label: 'অ্যাডমিন ও রোল' }],
    actionsHtml: `
      <select id="tb-adm-role-preview" class="tb-select" style="width:auto;min-height:40px;" aria-label="রোল প্রিভিউ">
        ${roles.map((r) => `<option value="${esc(r.id)}" ${r.id === getCurrentRoleId() ? 'selected' : ''}>প্রিভিউ: ${esc(r.label || r.name)}</option>`).join('')}
      </select>
      ${renderButton({ label: 'নতুন অ্যাডমিন', variant: 'primary', icon: 'plus', size: 'sm', id: 'tb-adm-add-btn' })}
    `,
  });

  const bodyEl = root.querySelector('#tb-admins-body');

  function openAdminModal(adm = null) {
    const a = adm || { name: '', email: '', phone: '', role_id: 'manager', is_active: true };
    openOverlay({
      title: adm ? `সম্পাদনা: ${a.name}` : 'নতুন অ্যাডমিন যোগ করুন',
      size: 'md',
      bodyHtml: `<form id="tb-adm-form" class="tb-stack">
        <!-- @csrf -->
        ${renderInput({ label: 'নাম', name: 'name', value: a.name, required: true })}
        <div class="tb-form-row">
          ${renderInput({ label: 'ইমেইল', name: 'email', type: 'email', value: a.email, required: true })}
          ${renderInput({ label: 'ফোন', name: 'phone', value: a.phone, required: true })}
        </div>
        ${renderSelect({
          label: 'রোল',
          name: 'role_id',
          value: a.role_id,
          options: roles.map((r) => ({ value: r.id, label: `${r.name} (${r.label || r.name})` })),
        })}
        <div class="tb-field">
          <label class="tb-label" for="tb-adm-pw">পাসওয়ার্ড ${adm ? '(বদলাতে চাইলে লিখুন)' : ''}</label>
          <input id="tb-adm-pw" name="password" type="password" class="tb-input" placeholder="কমপক্ষে ৮ অক্ষরের শক্তিশালী পাসওয়ার্ড">
          <div style="margin-top:6px;">
            <div id="tb-pw-strength-bar">${renderProgressBar({ value: 0, max: 100, tone: 'err' })}</div>
            <span id="tb-pw-strength-txt" class="tb-muted" style="font-size:12px;">শক্তিমানতা: অক্ষর, সংখ্যা ও চিহ্ন ব্যবহার করুন</span>
          </div>
        </div>
        ${renderToggle({ label: 'অ্যাকাউন্ট সক্রিয়', name: 'is_active', checked: a.is_active !== false })}
      </form>`,
      footerHtml: `
        ${renderButton({ label: 'বাতিল', variant: 'ghost', attrs: 'data-close-overlay' })}
        ${renderButton({ label: 'সংরক্ষণ', variant: 'primary', icon: 'save', id: 'tb-adm-save' })}`,
      onMount: (ov, close) => {
        const f = ov.querySelector('#tb-adm-form');
        bindFormWidgets(f);

        const pwIn = f.querySelector('#tb-adm-pw');
        pwIn?.addEventListener('input', () => {
          const v = pwIn.value;
          let score = 0;
          if (v.length >= 6) score += 30;
          if (v.length >= 10) score += 20;
          if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score += 20;
          if (/\d/.test(v)) score += 15;
          if (/[^A-Za-z0-9]/.test(v)) score += 15;
          const tone = score >= 75 ? 'ok' : score >= 45 ? 'gold' : 'err';
          const lbl = score >= 75 ? 'শক্তিশালী' : score >= 45 ? 'মাঝারি' : 'দুর্বল';
          f.querySelector('#tb-pw-strength-bar').innerHTML = renderProgressBar({ value: score, max: 100, tone });
          f.querySelector('#tb-pw-strength-txt').textContent = `পাসওয়ার্ড শক্তি: ${lbl}`;
        });

        ov.querySelector('#tb-adm-save')?.addEventListener('click', async () => {
          const name = f.querySelector('[name="name"]').value.trim();
          const email = f.querySelector('[name="email"]').value.trim();
          if (!name || !email) return showToast('নাম ও ইমেইল দিন', { type: 'err' });
          const next = {
            id: a.id || Date.now(),
            name,
            email,
            phone: f.querySelector('[name="phone"]').value.trim(),
            role_id: f.querySelector('[name="role_id"]').value,
            is_active: f.querySelector('[name="is_active"]').checked,
            last_login: a.last_login || new Date().toISOString(),
          };
          const list = [...(adminData.admins || [])];
          if (adm) {
            const idx = list.findIndex((x) => x.id === a.id);
            if (idx >= 0) list[idx] = next;
          } else {
            list.push(next);
          }
          adminData = { ...adminData, admins: list };
          await api.replaceAll('admins', adminData);
          close();
          showToast('অ্যাডমিন তথ্য সংরক্ষিত হয়েছে');
          render();
        });
      },
    });
  }

  function render() {
    const admins = adminData.admins || [];
    const sessions = adminData.sessions || [];
    const activeRole = roles.find((r) => r.id === selectedRoleId) || roles[0];

    bodyEl.innerHTML = `
      <div class="tb-card tb-card--compact" style="background:var(--info-bg);border-color:var(--info);font-size:13px;">
        ${ic('shield', 'tb-ic--sm')} <strong>নিরাপত্তা নোট:</strong> <code class="tb-mono">data-permission</code> দিয়ে UI-তে মেনু/বাটন লুকানো হয়; প্রোডাকশনে Laravel Middleware/Policy দিয়ে ব্যাকএন্ডেও অনুমতি যাচাই করতে হবে।
      </div>

      <div id="tb-adm-tabs"></div>

      ${activeTab === 'admins' ? `
        <div class="tb-card">
          <div class="tb-dt-scroll">
            <table class="tb-table">
              <thead><tr><th>অ্যাডমিন</th><th>ইমেইল ও ফোন</th><th>রোল</th><th>শেষ লগইন</th><th>সক্রিয়</th><th>অ্যাকশন</th></tr></thead>
              <tbody>
                ${admins.map((a) => {
                  const rObj = roles.find((r) => r.id === a.role_id);
                  return `<tr>
                    <td><div class="tb-row" style="gap:10px;">${renderAvatar({ name: a.name })}<strong>${esc(a.name)}</strong></div></td>
                    <td><div>${esc(a.email)}</div><div class="tb-muted tb-mono" style="font-size:12px;">${esc(a.phone)}</div></td>
                    <td>${renderBadge(rObj?.name || a.role_id, a.role_id === 'super_admin' ? 'warn' : 'info')}</td>
                    <td>${formatDate(a.last_login, true)}</td>
                    <td><label class="tb-toggle" style="min-height:32px;"><input type="checkbox" data-adm-tog="${a.id}" ${a.is_active ? 'checked' : ''}><span class="tb-toggle-track"></span></label></td>
                    <td>
                      <div class="tb-row" style="gap:4px;">
                        <button type="button" class="tb-btn-ic" data-adm-edit="${a.id}" aria-label="সম্পাদনা">${ic('pencil', 'tb-ic--sm')}</button>
                        <button type="button" class="tb-btn-ic tb-btn-ic--danger" data-adm-del="${a.id}" aria-label="মুছুন">${ic('trash-2', 'tb-ic--sm')}</button>
                      </div>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : activeTab === 'roles' ? `
        <div class="tb-grid">
          <div class="tb-col-4">
            <div class="tb-card tb-stack">
              <div class="tb-between">
                <h3 class="tb-card-title" style="font-size:16px;">রোল তালিকা</h3>
                ${renderButton({ label: 'নতুন রোল', variant: 'outline', size: 'sm', icon: 'plus', id: 'tb-role-add' })}
              </div>
              <div class="tb-stack" style="gap:6px;">
                ${roles.map((r) => `
                  <button type="button" class="tb-pop-item" data-role-sel="${esc(r.id)}"
                          style="justify-content:space-between;border:1px solid ${r.id === activeRole?.id ? 'var(--gold)' : 'var(--bd)'};${r.id === activeRole?.id ? 'background:var(--warn-bg);' : ''}">
                    <div style="text-align:left;">
                      <div style="font-weight:700;">${esc(r.name)}</div>
                      <div class="tb-muted" style="font-size:12px;">${esc(r.label || '')}</div>
                    </div>
                  </button>`).join('')}
              </div>
            </div>
          </div>

          <div class="tb-col-8">
            <div class="tb-card tb-stack">
              <div class="tb-between">
                <div>
                  <h3 class="tb-card-title">${esc(activeRole?.name)} — অনুমতি ম্যাট্রিক্স</h3>
                  <p class="tb-muted" style="font-size:12.5px;">${esc(activeRole?.description || '')}</p>
                </div>
                ${renderButton({ label: 'অনুমতি সংরক্ষণ', variant: 'primary', size: 'sm', icon: 'save', id: 'tb-role-save' })}
              </div>
              ${renderPermissionMatrix({
                sections: PERM_SECTIONS,
                actions: PERM_ACTIONS,
                selected: activeRole?.permissions || {},
              })}
            </div>
          </div>
        </div>
      ` : `
        <div class="tb-card">
          <div class="tb-dt-scroll">
            <table class="tb-table">
              <thead><tr><th>অ্যাডমিন</th><th>ডিভাইস ও ব্রাউজার</th><th>IP ও অবস্থান</th><th>অবস্থা</th><th>অ্যাকশন</th></tr></thead>
              <tbody>
                ${sessions.map((ss) => `<tr>
                  <td><strong>${esc(ss.admin)}</strong></td>
                  <td>${esc(ss.device)}</td>
                  <td><span class="tb-mono">${esc(ss.ip)}</span> · ${esc(ss.location)}</td>
                  <td>${renderBadge(ss.active_at, ss.current ? 'ok' : 'neutral')}</td>
                  <td>
                    ${ss.current ? '<span class="tb-muted">বর্তমান সেশন</span>' : `<button type="button" class="tb-btn tb-btn--danger-outline tb-btn--sm" data-kill-session="${ss.id}">সেশন শেষ করুন</button>`}
                  </td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `}`;

    const tabsEl = bodyEl.querySelector('#tb-adm-tabs');
    tabsEl.innerHTML = renderTabs({
      activeId: activeTab,
      tabs: [
        { id: 'admins', label: 'অ্যাডমিন', count: admins.length },
        { id: 'roles', label: 'রোল ও অনুমতি', count: roles.length },
        { id: 'sessions', label: 'সক্রিয় সেশন', count: sessions.length },
      ],
    });
    bindTabs(tabsEl, (id) => { activeTab = id; render(); });
  }

  root.querySelector('#tb-adm-add-btn')?.addEventListener('click', () => openAdminModal(null));
  root.querySelector('#tb-adm-role-preview')?.addEventListener('change', (e) => {
    const val = e.target.value;
    const roleObj = roles.find((r) => r.id === val);
    store.set('preview_role_label', roleObj?.label || roleObj?.name || val);
    setPreviewRole(val);
    showToast(`রোল প্রিভিউ: ${roleObj?.name}`);
  });

  bodyEl.addEventListener('click', async (e) => {
    const ed = e.target.closest('[data-adm-edit]');
    if (ed) {
      const a = adminData.admins.find((x) => x.id === Number(ed.dataset.admEdit));
      if (a) openAdminModal(a);
      return;
    }
    const del = e.target.closest('[data-adm-del]');
    if (del) {
      const id = Number(del.dataset.admDel);
      if (id === 1) return showToast('প্রধান Super Admin মোছা যাবে না', { type: 'warn' });
      openConfirmDialog({
        title: 'অ্যাডমিন মুছবেন?',
        message: 'এই অ্যাডমিন অ্যাকাউন্টটি মুছে ফেলা হবে।',
        onConfirm: async () => {
          adminData = { ...adminData, admins: adminData.admins.filter((x) => x.id !== id) };
          await api.replaceAll('admins', adminData);
          showToast('অ্যাডমিন মুছে ফেলা হয়েছে', { type: 'err' });
          render();
        },
      });
      return;
    }
    const rSel = e.target.closest('[data-role-sel]');
    if (rSel) {
      selectedRoleId = rSel.dataset.roleSel;
      render();
      return;
    }
    if (e.target.closest('#tb-role-save')) {
      const perms = {};
      bodyEl.querySelectorAll('[data-perm-sec]:checked').forEach((cb) => {
        const sec = cb.dataset.permSec;
        if (!perms[sec]) perms[sec] = [];
        perms[sec].push(cb.dataset.permAct);
      });
      await api.update('roles', selectedRoleId, { permissions: perms });
      roles = await api.list('roles');
      await initPermissions();
      showToast('রোলের অনুমতি ম্যাট্রিক্স সংরক্ষিত হয়েছে');
      render();
      return;
    }
    if (e.target.closest('#tb-role-add')) {
      openOverlay({
        title: 'নতুন রোল তৈরি করুন',
        size: 'sm',
        bodyHtml: `<div class="tb-stack">
          ${renderInput({ label: 'রোলের নাম (ইংরেজি)', name: 'r_name', placeholder: 'Support Manager', required: true })}
          ${renderInput({ label: 'বাংলা লেবেল', name: 'r_label', placeholder: 'সাপোর্ট ম্যানেজার' })}
        </div>`,
        footerHtml: renderButton({ label: 'তৈরি করুন', variant: 'primary', id: 'tb-r-create' }),
        onMount: (ov, close) => {
          ov.querySelector('#tb-r-create')?.addEventListener('click', async () => {
            const name = ov.querySelector('[name="r_name"]').value.trim();
            if (!name) return;
            const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
            await api.create('roles', { id, name, label: ov.querySelector('[name="r_label"]').value || name, description: 'কাস্টম রোল', permissions: { dashboard: ['view'] } });
            roles = await api.list('roles');
            selectedRoleId = id;
            close();
            showToast(`নতুন রোল "${name}" তৈরি হয়েছে`);
            render();
          });
        },
      });
      return;
    }
    const ks = e.target.closest('[data-kill-session]');
    if (ks) {
      const sid = Number(ks.dataset.killSession);
      adminData = { ...adminData, sessions: adminData.sessions.filter((x) => x.id !== sid) };
      await api.replaceAll('admins', adminData);
      showToast('সেশন বিচ্ছিন্ন করা হয়েছে');
      render();
    }
  });

  bodyEl.addEventListener('change', async (e) => {
    const tog = e.target.closest('[data-adm-tog]');
    if (tog) {
      const id = Number(tog.dataset.admTog);
      adminData = { ...adminData, admins: adminData.admins.map((a) => (a.id === id ? { ...a, is_active: tog.checked } : a)) };
      await api.replaceAll('admins', adminData);
      showToast('অ্যাডমিন অবস্থা হালনাগাদ হয়েছে');
    }
  });

  render();
}

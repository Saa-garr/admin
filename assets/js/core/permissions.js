/* ভূমিকা ও অনুমতি যাচাই (UI-ভিত্তিক লুকানো; প্রোডাকশনে ব্যাকএন্ডেও যাচাই বাধ্যতামূলক হবে) */

import { api } from './api.js';
import { store } from './store.js';

let rolesCache = [];
let currentRoleId = store.get('preview_role', 'super_admin') || 'super_admin';

export async function initPermissions() {
  const data = await api.list('roles');
  rolesCache = Array.isArray(data) ? data : [];
  return rolesCache;
}

export function getRoles() {
  return rolesCache;
}

export function getCurrentRoleId() {
  return currentRoleId;
}

export function getCurrentRole() {
  return rolesCache.find((r) => r.id === currentRoleId) || rolesCache[0] || {
    id: 'super_admin',
    name: 'Super Admin',
    permissions: { '*': ['*'] },
  };
}

export function setPreviewRole(roleId) {
  currentRoleId = roleId;
  store.set('preview_role', roleId);
  applyPermissionDom();
  store.emit('role_changed', roleId);
}

/**
 * যেমন: hasPermission('orders.edit') বা hasPermission('products.view')
 */
export function hasPermission(permKey) {
  if (!permKey) return true;
  const role = getCurrentRole();
  const perms = role.permissions || {};
  if (perms['*']?.includes('*')) return true;
  const [section, action = 'view'] = String(permKey).split('.');
  const list = perms[section] || [];
  return list.includes('*') || list.includes(action);
}

/** DOM-এ data-permission="..." থাকা উপাদানগুলো রোল অনুযায়ী দেখায়/লুকায় */
export function applyPermissionDom(root = document) {
  root.querySelectorAll('[data-permission]').forEach((el) => {
    const allowed = hasPermission(el.dataset.permission);
    el.hidden = !allowed;
    el.classList.toggle('tb-perm-denied', !allowed);
  });
}

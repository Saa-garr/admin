/* PageHeader, Tabs, Accordion, Stepper, EmptyState, Skeleton, SortableList, Calendar ও PermissionMatrix */

import { ic } from '../core/icons.js';
import { esc, bn } from '../core/format.js';
import { renderButton } from './button.js';

export function renderPageHeader({ title, subtitle = '', breadcrumbs = [], actionsHtml = '' }) {
  const crumbs = breadcrumbs
    .map((b, i) =>
      b.href && i < breadcrumbs.length - 1
        ? `<a href="${esc(b.href)}">${esc(b.label)}</a>`
        : `<span>${esc(b.label)}</span>`
    )
    .join('<span>/</span>');

  return `
    <header class="tb-page-head">
      <div class="tb-page-head-main">
        ${crumbs ? `<nav class="tb-breadcrumb" aria-label="ব্রেডক্রাম্ব">${crumbs}</nav>` : ''}
        <h1 class="tb-page-title">${esc(title)}</h1>
        ${subtitle ? `<p class="tb-page-subtitle">${esc(subtitle)}</p>` : ''}
      </div>
      ${actionsHtml ? `<div class="tb-page-actions">${actionsHtml}</div>` : ''}
    </header>`;
}

export function renderTabs({ tabs = [], activeId = '', id = 'tb-tabs' }) {
  return `
    <div class="tb-tabs" role="tablist" id="${esc(id)}">
      ${tabs
        .map(
          (t) => `<button type="button" role="tab" class="tb-tab${t.id === activeId ? ' is-active' : ''}"
            data-tab-id="${esc(t.id)}" aria-selected="${t.id === activeId ? 'true' : 'false'}">
            ${t.icon ? ic(t.icon, 'tb-ic--sm') : ''}
            <span>${esc(t.label)}</span>
            ${t.count !== undefined ? `<span class="tb-tab-count">${bn(t.count)}</span>` : ''}
          </button>`
        )
        .join('')}
    </div>`;
}

export function bindTabs(container, onChange) {
  container.addEventListener('click', (e) => {
    const tab = e.target.closest('.tb-tab');
    if (!tab) return;
    const wrap = tab.closest('.tb-tabs');
    wrap.querySelectorAll('.tb-tab').forEach((el) => {
      el.classList.remove('is-active');
      el.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('is-active');
    tab.setAttribute('aria-selected', 'true');
    if (typeof onChange === 'function') onChange(tab.dataset.tabId);
  });
}

export function renderAccordion({ items = [], id = 'tb-acc' }) {
  return `
    <div class="tb-acc" id="${esc(id)}">
      ${items
        .map(
          (it, idx) => `
          <div class="tb-acc-item${idx === 0 || it.open ? ' is-open' : ''}">
            <button type="button" class="tb-acc-head" aria-expanded="${idx === 0 || it.open ? 'true' : 'false'}">
              <span>${esc(it.title)}</span>
              ${ic('chevron-down', 'tb-ic--sm')}
            </button>
            <div class="tb-acc-body">${it.bodyHtml ?? esc(it.body ?? '')}</div>
          </div>`
        )
        .join('')}
    </div>`;
}

export function bindAccordions(root = document) {
  root.addEventListener('click', (e) => {
    const head = e.target.closest('.tb-acc-head');
    if (!head) return;
    const item = head.closest('.tb-acc-item');
    const isOpen = item.classList.toggle('is-open');
    head.setAttribute('aria-expanded', String(isOpen));
  });
}

export function renderStepper({ steps = [], current = 0 }) {
  return `
    <div class="tb-stepper">
      ${steps
        .map((label, idx) => {
          const cls = idx < current ? 'is-done' : idx === current ? 'is-active' : '';
          const line = idx < steps.length - 1 ? '<span class="tb-step-line"></span>' : '';
          return `
            <div class="tb-step ${cls}">
              <span class="tb-step-num">${idx < current ? ic('check', 'tb-ic--sm') : bn(idx + 1)}</span>
              <span>${esc(label)}</span>
            </div>${line}`;
        })
        .join('')}
    </div>`;
}

export function renderEmptyState({ icon = 'package', title = 'কোনো তথ্য নেই', description = '', actionLabel = '', actionId = '' }) {
  return `
    <div class="tb-empty">
      <div class="tb-empty-ic">${ic(icon, 'tb-ic--lg')}</div>
      <h3 style="font-size:var(--fs-md);">${esc(title)}</h3>
      ${description ? `<p class="tb-muted" style="max-width:360px;font-size:var(--fs-sm);">${esc(description)}</p>` : ''}
      ${actionLabel ? renderButton({ label: actionLabel, variant: 'primary', icon: 'plus', id: actionId }) : ''}
    </div>`;
}

export function renderTableSkeleton(rows = 5, cols = 4) {
  return Array.from({ length: rows })
    .map(
      () => `<div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:12px;margin-bottom:12px;">
        ${Array.from({ length: cols }).map(() => '<div class="tb-skel" style="height:22px;"></div>').join('')}
      </div>`
    )
    .join('');
}

export function renderSortableList({ id = 'tb-sort-list', items = [] }) {
  return `
    <div class="tb-sortable" id="${esc(id)}">
      ${items
        .map(
          (it) => `<div class="tb-sort-item" data-sort-item data-id="${esc(it.id)}">
            <div class="tb-row" style="gap:10px;min-width:0;">
              <span class="tb-drag-handle" title="টেনে ক্রম বদলান">${ic('grip-vertical', 'tb-ic--sm')}</span>
              <span style="font-weight:500;">${it.html || esc(it.label)}</span>
            </div>
            ${it.rightHtml || ''}
          </div>`
        )
        .join('')}
    </div>`;
}

export function renderCalendar({ monthLabel = 'নভেম্বর ২০২৬', daysCount = 30, events = {} } = {}) {
  const days = Array.from({ length: daysCount }, (_, i) => {
    const d = i + 1;
    const ev = events[d];
    return `<div class="tb-cal-day${ev ? ' is-event' : ''}${d === 30 ? ' is-today' : ''}" title="${esc(ev || '')}">
      <span>${bn(d)}</span>
    </div>`;
  }).join('');
  return `
    <div class="tb-cal">
      <div class="tb-between" style="margin-bottom:10px;">
        <strong>${esc(monthLabel)}</strong>
        <span class="tb-muted" style="font-size:12px;">সোনালি দিন = সক্রিয় ক্যাম্পেইন</span>
      </div>
      <div class="tb-cal-grid">${days}</div>
    </div>`;
}

export function renderPermissionMatrix({ sections = [], actions = [], selected = {} }) {
  return `
    <div class="tb-matrix-wrap">
      <table class="tb-matrix">
        <thead>
          <tr>
            <th>মডিউল / সেকশন</th>
            ${actions.map((a) => `<th>${esc(a.label)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${sections
            .map(
              (sec) => `<tr>
                <td>${esc(sec.label)}</td>
                ${actions
                  .map((act) => {
                    const checked = (selected[sec.id] || []).includes(act.id) || (selected['*'] || []).includes('*');
                    return `<td>
                      <input type="checkbox" data-perm-sec="${esc(sec.id)}" data-perm-act="${esc(act.id)}"
                             ${checked ? 'checked' : ''} aria-label="${esc(sec.label)} - ${esc(act.label)}">
                    </td>`;
                  })
                  .join('')}
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>`;
}

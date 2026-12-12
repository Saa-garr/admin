/* কার্ড, StatCard, MiniStat, Badge, ProgressBar, Avatar, KeyValueList ও Timeline কম্পোনেন্ট */

import { ic } from '../core/icons.js';
import { esc, bn, initials } from '../core/format.js';

const STATUS_MAP = {
  active: { label: 'সক্রিয়', cls: 'ok' },
  inactive: { label: 'নিষ্ক্রিয়', cls: 'neutral' },
  draft: { label: 'ড্রাফট', cls: 'neutral' },
  paid: { label: 'পরিশোধিত', cls: 'ok' },
  verified: { label: 'যাচাইকৃত', cls: 'ok' },
  partial: { label: 'অগ্রিম + বাকি', cls: 'warn' },
  unpaid: { label: 'অপরিশোধিত', cls: 'err' },
  pending: { label: 'পেন্ডিং', cls: 'warn' },
  scheduled: { label: 'শিডিউলড', cls: 'warn' },
  advance: { label: 'অগ্রিম', cls: 'warn' },
  confirmed: { label: 'নিশ্চিত', cls: 'info' },
  processing: { label: 'প্রসেসিং', cls: 'info' },
  shipped: { label: 'শিপড', cls: 'info' },
  delivered: { label: 'ডেলিভারি সম্পন্ন', cls: 'ok' },
  cancelled: { label: 'বাতিল', cls: 'err' },
  expired: { label: 'মেয়াদোত্তীর্ণ', cls: 'err' },
  out_of_stock: { label: 'স্টক শেষ', cls: 'err' },
  failed: { label: 'ব্যর্থ', cls: 'err' },
  returned: { label: 'রিটার্নড', cls: 'neutral' },
  refunded: { label: 'রিফান্ডেড', cls: 'neutral' },
  in_stock: { label: 'স্টকে আছে', cls: 'ok' },
  low_stock: { label: 'কম স্টক', cls: 'warn' },
};

export function renderStatusBadge(status, customLabel = '') {
  const info = STATUS_MAP[status] || { label: customLabel || status || 'অজানা', cls: 'neutral' };
  const text = customLabel || info.label;
  return `<span class="tb-badge tb-badge--${info.cls}"><span class="tb-badge-dot" aria-hidden="true"></span><span>${esc(text)}</span></span>`;
}

export function renderBadge(label, tone = 'neutral') {
  return `<span class="tb-badge tb-badge--${esc(tone)}">${esc(label)}</span>`;
}

export function renderStatCard({ label, value, icon = 'package', tone = 'ok', trend = null, sub = '' }) {
  const trendUp = trend !== null && Number(trend) >= 0;
  const trendHtml =
    trend !== null
      ? `<span class="tb-trend tb-trend--${trendUp ? 'up' : 'down'}">
           ${ic(trendUp ? 'trending-up' : 'trending-down', 'tb-ic--sm')}
           <span>${trendUp ? '+' : ''}${bn(trend)}%</span>
         </span>`
      : '<span></span>';

  return `
    <article class="tb-stat-card">
      <div class="tb-stat-top">
        <div>
          <div class="tb-stat-label">${esc(label)}</div>
          <div class="tb-stat-val tb-num">${esc(value)}</div>
        </div>
        <div class="tb-stat-ic${tone !== 'ok' ? ` tb-stat-ic--${esc(tone)}` : ''}">
          ${ic(icon)}
        </div>
      </div>
      <div class="tb-stat-foot">
        ${trendHtml}
        <span class="tb-muted">${esc(sub)}</span>
      </div>
    </article>`;
}

export function renderMiniStat({ label, value, icon = 'circle-alert', alertDot = false, href = '' }) {
  const tag = href ? 'a' : 'div';
  const hrefAttr = href ? `href="${esc(href)}"` : '';
  return `
    <${tag} ${hrefAttr} class="tb-mini-stat">
      <div>
        <div class="tb-mini-stat-label">
          ${alertDot ? '<span class="tb-alert-dot" aria-hidden="true"></span>' : ''}
          <span>${esc(label)}</span>
        </div>
        <div class="tb-mini-stat-val tb-num">${esc(value)}</div>
      </div>
      <span class="tb-muted">${ic(icon, 'tb-ic--sm')}</span>
    </${tag}>`;
}

export function renderProgressBar({ value = 0, max = 100, tone = 'ok' }) {
  const pctVal = Math.max(0, Math.min(100, (Number(value) / Math.max(1, Number(max))) * 100));
  return `
    <div class="tb-progress" role="progressbar" aria-valuenow="${Math.round(pctVal)}" aria-valuemin="0" aria-valuemax="100">
      <div class="tb-progress-fill tb-progress-fill--${esc(tone)}" style="width:${pctVal}%"></div>
    </div>`;
}

export function renderAvatar({ name = '', src = '' }) {
  if (src) {
    return `<span class="tb-avatar"><img src="${esc(src)}" alt="${esc(name)}" loading="lazy"></span>`;
  }
  return `<span class="tb-avatar" aria-label="${esc(name)}">${esc(initials(name))}</span>`;
}

export function renderKeyValueList(items = []) {
  return `<dl class="tb-kv-list">${items
    .map(
      ([k, v]) => `<div class="tb-kv-row"><dt class="tb-kv-k">${esc(k)}</dt><dd class="tb-kv-v">${v}</dd></div>`
    )
    .join('')}</dl>`;
}

export function renderTimeline(steps = []) {
  return `<ol class="tb-timeline">${steps
    .map((s) => {
      const stateCls = s.state === 'done' ? 'is-done' : s.state === 'current' ? 'is-current' : s.state === 'err' ? 'is-err' : '';
      const iconName = s.state === 'err' ? 'x' : s.state === 'done' ? 'check' : 'clock';
      return `
        <li class="tb-tl-item ${stateCls}">
          <span class="tb-tl-dot">${ic(iconName, 'tb-ic--sm')}</span>
          <div class="tb-tl-body">
            <div class="tb-tl-title">${esc(s.title)}</div>
            ${s.meta ? `<div class="tb-tl-meta">${esc(s.meta)}</div>` : ''}
          </div>
        </li>`;
    })
    .join('')}</ol>`;
}

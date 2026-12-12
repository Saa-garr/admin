/* থিম টোকেন ম্যানেজার — theme.config.json এবং localStorage['tb_admin_theme'] থেকে রানটাইমে :root আপডেট করে */

import { setCustomLabels } from './i18n.js';
import { store } from './store.js';

const THEME_STORAGE_KEY = 'tb_admin_theme';

let defaultConfig = null;
let activeConfig = null;

const FONT_STACKS = {
  'Hind Siliguri': "'Hind Siliguri', system-ui, -apple-system, sans-serif",
  'Noto Sans Bengali': "'Noto Sans Bengali', 'Hind Siliguri', system-ui, sans-serif",
  System: "system-ui, -apple-system, 'Segoe UI', sans-serif",
};

const BUTTON_SIZES = {
  sm: { py: '7px', px: '14px' },
  md: { py: '10px', px: '20px' },
  lg: { py: '13px', px: '26px' },
};

const CARD_SHADOWS = {
  none: 'none',
  soft: '0 1px 3px #14573a0f, 0 8px 18px #14573a0b',
  strong: '0 4px 12px #14573a18, 0 18px 34px #14573a1a',
};

function deepMerge(base, override) {
  const out = { ...(base || {}) };
  Object.entries(override || {}).forEach(([k, v]) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out[k] = deepMerge(out[k] || {}, v);
    } else {
      out[k] = v;
    }
  });
  return out;
}

export async function initTheme() {
  try {
    const res = await fetch('./data/theme.config.json');
    defaultConfig = await res.json();
  } catch (e) {
    defaultConfig = {
      colors: { '--g': '#14573a', '--g2': '#2e9b4f', '--gold': '#c8940f', '--sb-bg': '#0f2a1e' },
      font: { family: 'Hind Siliguri', baseSize: 15, headWeight: 700 },
      button: { radius: 8, size: 'md', primaryColor: '#c8940f' },
      icon: { size: 20, stroke: 2 },
      layout: { sidebar: 'expanded', sidebarSide: 'left', density: 'comfortable', contentWidth: 'full', cardRadius: 12, cardShadow: 'soft' },
      labels: {},
      topbar: { showSearch: true, showQuickAdd: true, showThemeBtn: true, showNotifications: true, showProfile: true },
      footer: { visible: true },
      mode: 'light',
    };
  }

  let saved = null;
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch (e) {}

  activeConfig = deepMerge(defaultConfig, saved || {});
  applyTheme(activeConfig, false);
  return activeConfig;
}

export function getThemeConfig() {
  return activeConfig || defaultConfig;
}

export function getDefaultThemeConfig() {
  return JSON.parse(JSON.stringify(defaultConfig));
}

export function applyTheme(cfg, persist = true) {
  activeConfig = deepMerge(defaultConfig || {}, cfg);
  const root = document.documentElement;

  // মোড (লাইট/ডার্ক)
  if (activeConfig.mode === 'dark') {
    root.setAttribute('data-theme', 'dark');
  } else {
    root.removeAttribute('data-theme');
  }

  // রং টোকেন (লাইট মোডে কাস্টম bg অনুমোদিত; ডার্ক মোডে ডার্ক টোকেন সুরক্ষিত)
  Object.entries(activeConfig.colors || {}).forEach(([token, val]) => {
    if (!val) return;
    if (activeConfig.mode === 'dark' && token === '--bg') {
      root.style.removeProperty('--bg');
      return;
    }
    root.style.setProperty(token, val);
  });

  // টাইপোগ্রাফি
  const font = activeConfig.font || {};
  if (font.family && FONT_STACKS[font.family]) {
    root.style.setProperty('--font', FONT_STACKS[font.family]);
  }
  if (font.baseSize) {
    root.style.setProperty('--fs-base', `${Number(font.baseSize)}px`);
  }
  if (font.headWeight) {
    root.style.setProperty('--fw-head', String(font.headWeight));
  }

  // বাটন
  const btn = activeConfig.button || {};
  if (btn.radius !== undefined) {
    root.style.setProperty('--btn-r', `${Number(btn.radius)}px`);
  }
  const sz = BUTTON_SIZES[btn.size] || BUTTON_SIZES.md;
  root.style.setProperty('--btn-py', sz.py);
  root.style.setProperty('--btn-px', sz.px);
  if (btn.primaryColor) {
    root.style.setProperty('--btn-primary-bg', btn.primaryColor);
  }

  // আইকন
  const ic = activeConfig.icon || {};
  if (ic.size) root.style.setProperty('--ic-size', `${Number(ic.size)}px`);
  if (ic.stroke) root.style.setProperty('--ic-stroke', String(ic.stroke));

  // লেআউট
  const lay = activeConfig.layout || {};
  root.setAttribute('data-sidebar-side', lay.sidebarSide || 'left');
  root.setAttribute('data-density', lay.density || 'comfortable');
  root.setAttribute('data-content-width', lay.contentWidth || 'full');
  if (lay.cardRadius !== undefined) {
    root.style.setProperty('--card-r', `${Number(lay.cardRadius)}px`);
  }
  if (lay.cardShadow && CARD_SHADOWS[lay.cardShadow] !== undefined) {
    root.style.setProperty('--card-shadow', CARD_SHADOWS[lay.cardShadow]);
  }

  // কাস্টম লেবেল
  setCustomLabels(activeConfig.labels || {});

  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(activeConfig));
    } catch (e) {}
  }
  store.emit('theme_changed', activeConfig);
  return activeConfig;
}

export function resetTheme() {
  try {
    localStorage.removeItem(THEME_STORAGE_KEY);
  } catch (e) {}
  document.documentElement.removeAttribute('style');
  return applyTheme(getDefaultThemeConfig(), false);
}

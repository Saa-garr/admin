/* হ্যাশ রাউটার ও পেজ-লোডার (pages/*.html ফ্র্যাগমেন্ট + পেজ কন্ট্রোলার মাউন্ট করে) */

import { applyPermissionDom } from './permissions.js';
import { hasUnsavedChanges, setUnsavedChanges } from './store.js';

const routes = [];
let currentRoute = null;
let mountEl = null;
let onRouteChangeCb = null;

export function registerRoute(pattern, config) {
  const paramNames = [];
  const regexStr = pattern
    .replace(/:[^/]+/g, (match) => {
      paramNames.push(match.slice(1));
      return '([^/]+)';
    })
    .replace(/\//g, '\\/');
  routes.push({
    pattern,
    regex: new RegExp(`^${regexStr}$`),
    paramNames,
    ...config,
  });
}

export function navigate(path, replace = false) {
  const target = path.startsWith('#') ? path : '#' + path;
  if (location.hash === target) {
    handleRoute();
    return;
  }
  if (replace) {
    history.replaceState(null, '', target);
    handleRoute();
  } else {
    location.hash = target;
  }
}

export function getCurrentPath() {
  const raw = location.hash.replace(/^#/, '') || '/dashboard';
  const [pathname, queryStr] = raw.split('?');
  return {
    pathname: pathname.startsWith('/') ? pathname : '/' + pathname,
    query: Object.fromEntries(new URLSearchParams(queryStr || '')),
  };
}

function matchRoute(pathname) {
  for (const r of routes) {
    const m = pathname.match(r.regex);
    if (m) {
      const params = {};
      r.paramNames.forEach((name, idx) => {
        params[name] = decodeURIComponent(m[idx + 1]);
      });
      return { route: r, params };
    }
  }
  return null;
}

async function loadFragment(fragmentPath) {
  const res = await fetch(`./pages/${fragmentPath}`);
  if (!res.ok) throw new Error(`পেজ ফ্র্যাগমেন্ট পাওয়া যায়নি: ${fragmentPath}`);
  return res.text();
}

async function handleRoute() {
  if (!mountEl) return;
  if (hasUnsavedChanges()) {
    const ok = window.confirm('সংরক্ষণ না করা পরিবর্তন আছে। তবুও কি এই পেজ ছেড়ে যাবেন?');
    if (!ok) {
      if (currentRoute) {
        history.replaceState(null, '', '#' + currentRoute.fullPath);
      }
      return;
    }
    setUnsavedChanges(false);
  }

  const { pathname, query } = getCurrentPath();
  const matched = matchRoute(pathname) || matchRoute('/dashboard');
  if (!matched) return;

  const { route, params } = matched;
  currentRoute = { ...route, params, query, fullPath: pathname };

  document.title = `${route.title || 'ড্যাশবোর্ড'} | তাইয়্যিব বাজার অ্যাডমিন`;

  try {
    if (route.fragment) {
      mountEl.innerHTML = await loadFragment(route.fragment);
    } else {
      mountEl.innerHTML = '';
    }
    if (typeof route.controller === 'function') {
      await route.controller(mountEl, { params, query, route });
    }
    applyPermissionDom(mountEl);
    window.scrollTo({ top: 0, behavior: 'auto' });
  } catch (err) {
    console.error('Router error:', err);
    mountEl.innerHTML = `
      <div class="tb-page">
        <div class="tb-card" style="padding:24px;">
          <h2>পেজ লোড করা যায়নি</h2>
          <p class="tb-muted">${err.message}</p>
        </div>
      </div>`;
  }

  if (typeof onRouteChangeCb === 'function') {
    onRouteChangeCb(currentRoute);
  }
}

export function initRouter(targetEl, onChange) {
  mountEl = targetEl;
  onRouteChangeCb = onChange;
  window.addEventListener('hashchange', handleRoute);
  if (!location.hash) {
    history.replaceState(null, '', '#/dashboard');
  }
  return handleRoute();
}

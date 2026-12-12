/* তাইয়্যিব বাজার অ্যাডমিন ড্যাশবোর্ড — বুটস্ট্র্যাপ ও রাউট রেজিস্ট্রেশন */

import { initTheme, getThemeConfig } from './core/theme.js';
import { initPermissions } from './core/permissions.js';
import { initRouter, registerRoute, navigate, getCurrentPath } from './core/router.js';
import { api } from './core/api.js';
import { store } from './core/store.js';
import { ic } from './core/icons.js';
import { loadMenuConfig, renderSidebar, bindSidebarEvents } from './components/sidebar.js';
import { renderTopbar } from './components/topbar.js';
import { renderFooter, renderBottomNav } from './components/footer.js';
import { openCommandPalette } from './components/command-palette.js';
import { openThemeCustomizer } from './components/customizer.js';
import { openWidgetManager } from './components/widget-manager.js';
import { mountComponentsDemo } from './pages/components-demo.js';
import { mountDashboard } from './pages/dashboard.js';
import { mountProductsList, mountProductForm } from './pages/products.js';
import { mountCategories } from './pages/categories.js';
import { mountBrands } from './pages/brands.js';
import { mountServices } from './pages/services.js';
import { mountInventory } from './pages/inventory.js';
import { mountShopSettings } from './pages/shop-settings.js';
import { mountOrdersList, mountOrderDetail } from './pages/orders.js';
import { mountCustomersList, mountCustomerDetail } from './pages/customers.js';
import { mountCoupons } from './pages/coupons.js';
import { mountPayments } from './pages/payments.js';
import { mountShipping } from './pages/shipping.js';
import { mountWholesale } from './pages/wholesale.js';
import { mountHomepage } from './pages/homepage.js';
import { mountWebsitePages } from './pages/pages.js';
import { mountNavigation } from './pages/navigation.js';
import { mountSearchSettings } from './pages/search.js';
import { mountPopups } from './pages/popups.js';
import { mountMessages } from './pages/messages.js';
import { mountNotifications } from './pages/notifications.js';
import { mountStores } from './pages/stores.js';
import { mountSettings } from './pages/settings.js';
import { mountAdmins } from './pages/admins.js';
import { mountReports } from './pages/reports.js';

const DEFAULT_PAGE_CONTROLLER = (title, desc) => async (el) => {
  el.innerHTML = `
    <div class="tb-page">
      <header class="tb-page-head">
        <div class="tb-page-head-main">
          <nav class="tb-breadcrumb" aria-label="ব্রেডক্রাম্ব">
            <a href="#/dashboard">ড্যাশবোর্ড</a>
            <span>/</span>
            <span>${title}</span>
          </nav>
          <h1 class="tb-page-title">${title}</h1>
          <p class="tb-page-subtitle">${desc}</p>
        </div>
      </header>
      <section class="tb-page-body">
        <div class="tb-card" style="padding:24px;background:var(--surface);border:1px solid var(--bd);border-radius:var(--card-r);box-shadow:var(--card-shadow);">
          <p class="tb-muted">এই মডিউলটি নির্ধারিত ধাপে যুক্ত করা হচ্ছে।</p>
        </div>
      </section>
    </div>
  `;
};

function registerAllRoutes() {
  registerRoute('/dashboard', {
    title: 'ড্যাশবোর্ড',
    fragment: 'dashboard.html',
    controller: mountDashboard,
  });

  registerRoute('/products', { title: 'পণ্য ব্যবস্থাপনা', fragment: 'products.html', controller: mountProductsList });
  registerRoute('/products/new', { title: 'নতুন পণ্য যোগ করুন', fragment: 'product-form.html', controller: mountProductForm });
  registerRoute('/products/:id/edit', { title: 'পণ্য সম্পাদনা', fragment: 'product-form.html', controller: mountProductForm });
  registerRoute('/categories', { title: 'ক্যাটাগরি', fragment: 'categories.html', controller: mountCategories });
  registerRoute('/brands', { title: 'ব্র্যান্ড', fragment: 'brands.html', controller: mountBrands });
  registerRoute('/services', { title: 'সার্ভিস ম্যানেজমেন্ট', fragment: 'services.html', controller: mountServices });
  registerRoute('/inventory', { title: 'ইনভেন্টরি ও স্টক', fragment: 'inventory.html', controller: mountInventory });
  registerRoute('/shop-settings', { title: 'শপ ও পণ্য পেজ সেটিংস', fragment: 'shop-settings.html', controller: mountShopSettings });
  registerRoute('/orders', { title: 'অর্ডার ম্যানেজমেন্ট', fragment: 'orders.html', controller: mountOrdersList });
  registerRoute('/orders/:id', { title: 'অর্ডার বিস্তারিত', fragment: 'order-detail.html', controller: mountOrderDetail });
  registerRoute('/customers', { title: 'গ্রাহক তালিকা', fragment: 'customers.html', controller: mountCustomersList });
  registerRoute('/customers/:id', { title: 'গ্রাহক প্রোফাইল', fragment: 'customer-detail.html', controller: mountCustomerDetail });
  registerRoute('/coupons', { title: 'কুপন ও ডিসকাউন্ট', fragment: 'coupons.html', controller: mountCoupons });
  registerRoute('/payments', { title: 'পেমেন্ট ও লেনদেন', fragment: 'payments.html', controller: mountPayments });
  registerRoute('/shipping', { title: 'শিপিং ও ডেলিভারি', fragment: 'shipping.html', controller: mountShipping });
  registerRoute('/wholesale', { title: 'পাইকারি ও অগ্রিম', fragment: 'wholesale.html', controller: mountWholesale });
  registerRoute('/homepage', { title: 'ব্যানার ও হোমপেজ', fragment: 'homepage.html', controller: mountHomepage });
  registerRoute('/pages', { title: 'ওয়েবসাইট পেজ', fragment: 'pages.html', controller: mountWebsitePages });
  registerRoute('/navigation', { title: 'নেভিগেশন ও ফুটার', fragment: 'navigation.html', controller: mountNavigation });
  registerRoute('/search', { title: 'সার্চ সেটিংস', fragment: 'search.html', controller: mountSearchSettings });
  registerRoute('/popups', { title: 'অফার পপআপ', fragment: 'popups.html', controller: mountPopups });
  registerRoute('/messages', { title: 'মেসেজ', fragment: 'messages.html', controller: mountMessages });
  registerRoute('/notifications', { title: 'নোটিফিকেশন ও লগ', fragment: 'notifications.html', controller: mountNotifications });
  registerRoute('/stores', { title: 'স্টোর / ব্রাঞ্চ', fragment: 'stores.html', controller: mountStores });
  registerRoute('/settings', { title: 'ওয়েবসাইট সেটিংস', fragment: 'settings.html', controller: mountSettings });
  registerRoute('/admins', { title: 'অ্যাডমিন ও রোল', fragment: 'admins.html', controller: mountAdmins });
  registerRoute('/reports', { title: 'রিপোর্ট ও অ্যানালিটিক্স', fragment: 'reports.html', controller: mountReports });

  registerRoute('/components', {
    title: 'কম্পোনেন্ট লাইব্রেরি',
    fragment: 'components-demo.html',
    controller: mountComponentsDemo,
  });
}

async function computeBadges() {
  try {
    const [orders, products, messages] = await Promise.all([
      api.list('orders'),
      api.list('products'),
      api.list('messages'),
    ]);
    return {
      pendingOrders: Array.isArray(orders) ? orders.filter((o) => o.status === 'pending').length : 3,
      lowStock: Array.isArray(products)
        ? products.filter((p) => Number(p.stock || 0) <= Number(p.low_stock_at || 10)).length
        : 2,
      unreadMessages: Array.isArray(messages) ? messages.filter((m) => !m.read).length : 2,
    };
  } catch (e) {
    return { pendingOrders: 3, lowStock: 2, unreadMessages: 2 };
  }
}

async function loadPartial(id, url) {
  const host = document.getElementById(id);
  if (!host) return;
  try {
    const res = await fetch(url);
    host.outerHTML = await res.text();
  } catch (e) {
    // ফলব্যাক
  }
}

async function bootstrap() {
  await Promise.all([
    initTheme(),
    initPermissions(),
    loadMenuConfig(),
    loadPartial('partial-sidebar', './partials/sidebar.html'),
    loadPartial('partial-topbar', './partials/topbar.html'),
    loadPartial('partial-footer', './partials/footer.html'),
  ]);

  const sidebarEl = document.getElementById('tb-sidebar');
  const overlayEl = document.getElementById('tb-sb-overlay');
  const topbarEl = document.getElementById('tb-topbar');
  const footerEl = document.getElementById('tb-footer');
  const bottomNavEl = document.getElementById('tb-bottom-nav');
  const pageMountEl = document.getElementById('tb-page-mount');
  const maintEl = document.getElementById('tb-maint-banner');

  const notifications = await api.list('notifications');
  const badges = await computeBadges();

  const sbActions = bindSidebarEvents(sidebarEl, overlayEl, {
    onLogout: () => {
      alert('ডেমো মোডে লগআউট: আসল সিস্টেমে এটি সেশন শেষ করে লগইন পেজে নিয়ে যাবে।');
    },
  });

  const refreshShell = async () => {
    const { pathname } = getCurrentPath();
    const latestBadges = await computeBadges();
    renderSidebar(sidebarEl, { currentRoute: pathname, badges: latestBadges });
    renderTopbar(topbarEl, {
      notifications: await api.list('notifications'),
      onMenuClick: () => sbActions?.openDrawer(),
      onOpenCustomizer: () => store.emit('open_customizer', true),
      onOpenCommandPalette: () => store.emit('open_command_palette', true),
    });
    renderFooter(footerEl);
    renderBottomNav(bottomNavEl, {
      currentRoute: pathname,
      onMoreClick: () => sbActions?.openDrawer(),
    });

    // মেইনটেন্যান্স ব্যানার চেক
    const settings = await api.list('settings');
    if (maintEl && settings && settings.maintenance_mode) {
      maintEl.hidden = false;
      maintEl.innerHTML = `
        <span>${ic('alert-triangle', 'tb-ic--sm')} <strong>সতর্কতা:</strong> ওয়েবসাইট মেইনটেন্যান্স মোড চালু আছে।</span>
        <a href="#/settings" style="text-decoration:underline;font-weight:600;">সেটিংস দেখুন</a>
      `;
    } else if (maintEl) {
      maintEl.hidden = true;
    }
  };

  registerAllRoutes();

  // কীবোর্ড শর্টকাট Ctrl+K
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      store.emit('open_command_palette', true);
    }
  });

  store.on('theme_changed', refreshShell);
  store.on('menu_changed', refreshShell);
  store.on('role_changed', refreshShell);
  store.on('data_changed', refreshShell);
  store.on('open_command_palette', () => openCommandPalette());
  store.on('open_customizer', () => openThemeCustomizer());
  store.on('open_widget_manager', () => openWidgetManager(() => {
    if (getCurrentPath().pathname === '/dashboard') {
      navigate('/dashboard', true);
    }
  }));

  // ডিফল্ট ট্যাবলেট মিনি সাইডবার অবস্থা
  if (window.innerWidth >= 768 && window.innerWidth <= 1023 && store.get('sb_mini') === null) {
    store.set('sb_mini', true);
  }

  await refreshShell();
  await initRouter(pageMountEl, async () => {
    await refreshShell();
  });
}

bootstrap();

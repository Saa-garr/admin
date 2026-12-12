# তাইয়্যিব বাজার — অ্যাডমিন ড্যাশবোর্ড (`admin/`)

তাইয়্যিব বাজার (তাইয়্যিব এগ্রো, খাতা-কলম, নূর লিবাস ও তাইয়্যিব টেক) ই-কমার্স প্ল্যাটফর্মের জন্য বিশুদ্ধ HTML + CSS Variables + Vanilla JS (ES Modules) ভিত্তিক অ্যাডমিন ড্যাশবোর্ড।

---

## ১. চালানোর নিয়ম

1. যেকোনো স্ট্যাটিক HTTP সার্ভার দিয়ে প্রজেক্টের রুট ফোল্ডার চালু করুন (ES Modules ও `fetch()` এর জন্য):
   ```bash
   python -m http.server 8080
   ```
   অথবা VS Code **Live Server** ব্যবহার করুন।
2. ব্রাউজারে খুলুন: `http://localhost:8080/admin/`
3. সব ডেটা `admin/data/*.json` এবং ব্রাউজারের `localStorage` থেকে লোড হয় (কোনো বিল্ড স্টেপ বা ব্যাকএন্ড সার্ভার লাগে না)।

---

## ২. ফোল্ডার কাঠামো

```
admin/
├── index.html                  ← AppShell + রাউটার মাউন্ট
├── partials/                   ← sidebar.html, topbar.html, footer.html (→ Blade @include)
├── pages/                      ← প্রতিটি পেজের স্বয়ংসম্পূর্ণ HTML ফ্র্যাগমেন্ট (→ Blade view)
├── assets/
│   ├── css/
│   │   ├── tokens.css          ← একমাত্র ডিজাইন টোকেন (রং, ফন্ট, স্পেসিং, রেডিয়াস, ছায়া)
│   │   ├── base.css            ← রিসেট, বাংলা টাইপোগ্রাফি, ফোকাস রিং
│   │   ├── layout.css          ← AppShell, সাইডবার, টপবার, ফুটার, বটম নেভ
│   │   └── components/         ← button, card, form, table, modal, misc
│   └── js/
│       ├── app.js              ← বুটস্ট্র্যাপ ও রাউট রেজিস্ট্রেশন
│       ├── core/               ← api, store, router, theme, permissions, i18n, format, icons, export
│       ├── components/         ← পুনর্ব্যবহারযোগ্য UI কম্পোনেন্ট
│       ├── pages/              ← প্রতিটি পেজের কন্ট্রোলার
│       └── vendor/             ← লোকাল chart.umd.js, sortable.min.js (CDN-নির্ভর নয়)
└── data/                       ← মক JSON ডেটা (→ ভবিষ্যতে Eloquent/API)
```

---

## ৩. ৫ ধাপে নতুন পেজ / কম্পোনেন্ট / মেনু আইটেম যোগ করার নিয়ম

1. **ফ্র্যাগমেন্ট তৈরি:** `admin/pages/new-page.html`-এ `<div class="tb-page">` ফ্র্যাগমেন্ট লিখুন।
2. **কন্ট্রোলার তৈরি:** `admin/assets/js/pages/new-page.js`-এ `export async function mountNewPage(root)` লিখুন এবং ডেটার জন্য `api.list(...)` ব্যবহার করুন।
3. **রাউট নিবন্ধন:** `admin/assets/js/app.js`-এ `registerRoute('/new-page', { title: '...', fragment: 'new-page.html', controller: mountNewPage })` যোগ করুন।
4. **মেনু যোগ:** `admin/data/menu.json`-এ উপযুক্ত গ্রুপের `items`-এ `{ id, label, route, icon, permission, visible }` যোগ করুন।
5. **কম্পোনেন্ট যোগ (প্রয়োজনে):** `admin/assets/js/components/xxx.js` এবং `admin/assets/css/components/xxx.css` বানিয়ে `admin/pages/components-demo.html`-এ উদাহরণ দিন।

---

## ৪. থিম টোকেন তালিকা (`tokens.css`)

| টোকেন | ডিফল্ট মান | কাজ |
|---|---|---|
| `--g` | `#14573a` | প্রধান ব্র্যান্ড সবুজ |
| `--g2` | `#2e9b4f` | দ্বিতীয় সবুজ ও সফল অবস্থা |
| `--gold` | `#c8940f` | সোনালি অ্যাকসেন্ট, সক্রিয় মেনু, CTA |
| `--bg` | `#f7f9f4` | পেজ ব্যাকগ্রাউন্ড |
| `--surface` | `#ffffff` | কার্ড ও প্যানেল |
| `--sb-bg` | `#0f2a1e` | সাইডবার ব্যাকগ্রাউন্ড |
| `--fs-base` | `15px` | মূল ফন্ট সাইজ |
| `--btn-r` | `8px` | বাটন গোলাকৃতি |
| `--row-h` | `56px` | টেবিল সারির উচ্চতা (compact-এ `40px`) |

টপবারের **থিম** বাটন থেকে এই সমস্ত টোকেন, ফন্ট, আইকন, লেআউট, মেনু ও উইজেট রানটাইমে কাস্টমাইজ করা যায় এবং JSON রপ্তানি/আমদানি করা যায়।

---

## ৫. Laravel (Blade + Controller + API)-এ রূপান্তর গাইড

1. **`admin/assets/js/core/api.js`:** `const MODE = 'mock'` পরিবর্তন করে `const MODE = 'live'` করুন। সব পেজ আগে থেকেই `api.list/get/create/update/remove` ব্যবহার করে।
2. **Blade Views:** `admin/index.html` → `layouts/admin.blade.php`, `partials/*.html` → `@include('admin.partials.*')`, এবং `pages/*.html` → `resources/views/admin/*.blade.php`।
3. **CSRF ও Auth:** প্রতিটি ফর্মে থাকা `<!-- @csrf -->` কমেন্টটি `@csrf` ডিরেক্টিভে বদলে নিন এবং `permissions.js`-এর রোল নিয়মগুলো Laravel Policy/Middleware-এ যুক্ত করুন।
4. **ডাটাবেস ও মডেল:** `admin/data/*.json`-এর প্রতিটি ফাইল (`products`, `categories`, `brands`, `orders`, `customers`, `coupons`, `stores`, `pages`, `banners`, `settings`, `roles`, `activity_logs`) সরাসরি `snake_case` কলামসহ Laravel Migration ও Eloquent Model-এ রূপান্তরযোগ্য।
5. **বাংলা অনুবাদ:** `admin/assets/js/core/i18n.js` ডিকশনারি `resources/lang/bn.json`-এ স্থানান্তর করুন।

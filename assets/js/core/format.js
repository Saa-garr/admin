/* বাংলা সংখ্যা, টাকা, তারিখ, স্লাগ ও নিরাপদ HTML ফরম্যাটিং হেল্পার */

/** সংখ্যাকে বাংলা অঙ্কে (০–৯) রূপান্তর করে */
export function bn(n) {
  if (n === null || n === undefined || n === '') return '০';
  const num = Number(n);
  if (Number.isNaN(num)) return String(n);
  return num.toLocaleString('bn-BD');
}

/** টাকার ফরম্যাট: ৳১,২৫০ */
export function tk(n) {
  return '৳' + bn(Math.round(Number(n) || 0));
}

/** শতাংশ ফরম্যাট: ১৫% */
export function pct(n) {
  return bn(Math.round(Number(n) || 0)) + '%';
}

const BN_MONTHS = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
];

/** তারিখ বাংলায় দেখায়: ১৫ নভেম্বর ২০২৬ */
export function formatDate(iso, withTime = false) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const day = bn(d.getDate());
  const month = BN_MONTHS[d.getMonth()];
  const year = String(d.getFullYear()).replace(/\d/g, (c) => '০১২৩৪৫৬৭৮৯'[c]);
  if (!withTime) return `${day} ${month} ${year}`;
  const hh = String(d.getHours()).padStart(2, '0').replace(/\d/g, (c) => '০১২৩৪৫৬৭৮৯'[c]);
  const mm = String(d.getMinutes()).padStart(2, '0').replace(/\d/g, (c) => '০১২৩৪৫৬৭৮৯'[c]);
  return `${day} ${month} ${year}, ${hh}:${mm}`;
}

/** HTML XSS থেকে নিরাপদ এস্কেপ */
export function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[c]);
}

/** RichText আউটপুট স্যানিটাইজ (অনিরাপদ script/on* অ্যাট্রিবিউট বাদ দেয়) */
export function sanitizeHtml(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = String(html ?? '');
  tpl.content.querySelectorAll('script,iframe,object,embed,style').forEach((el) => el.remove());
  tpl.content.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((attr) => {
      if (/^on/i.test(attr.name) || /^javascript:/i.test(attr.value)) {
        el.removeAttribute(attr.name);
      }
    });
  });
  return tpl.innerHTML;
}

/** বাংলা/ইংরেজি নাম থেকে ইংরেজি URL স্লাগ তৈরি */
const BN_TRANSLIT = {
  'অ': 'o', 'আ': 'a', 'ই': 'i', 'ঈ': 'i', 'উ': 'u', 'ঊ': 'u', 'ঋ': 'ri',
  'এ': 'e', 'ঐ': 'oi', 'ও': 'o', 'ঔ': 'ou',
  'া': 'a', 'ি': 'i', 'ী': 'i', 'ু': 'u', 'ূ': 'u', 'ৃ': 'ri',
  'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou',
  'ক': 'k', 'খ': 'kh', 'গ': 'g', 'ঘ': 'gh', 'ঙ': 'ng',
  'চ': 'ch', 'ছ': 'chh', 'জ': 'j', 'ঝ': 'jh', 'ঞ': 'n',
  'ট': 't', 'ঠ': 'th', 'ড': 'd', 'ঢ': 'dh', 'ণ': 'n',
  'ত': 't', 'থ': 'th', 'দ': 'd', 'ধ': 'dh', 'ন': 'n',
  'প': 'p', 'ফ': 'ph', 'ব': 'b', 'ভ': 'bh', 'ম': 'm',
  'য': 'j', 'র': 'r', 'ল': 'l', 'শ': 'sh', 'ষ': 'sh', 'স': 's', 'হ': 'h',
  'ড়': 'r', 'ঢ়': 'rh', 'য়': 'y', 'ৎ': 't', 'ং': 'ng', 'ঃ': 'h', 'ঁ': '',
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

export function slugify(text) {
  const mapped = String(text ?? '')
    .split('')
    .map((ch) => (ch in BN_TRANSLIT ? BN_TRANSLIT[ch] : ch))
    .join('');
  return mapped
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

/** অবতার আদ্যক্ষর বের করে */
export function initials(name) {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'অ';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return parts[0][0] + parts[1][0];
}

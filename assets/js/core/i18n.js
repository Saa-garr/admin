/* বাংলা UI লেবেল ডিকশনারি ও কাস্টমাইজযোগ্য টেক্সট সিস্টেম (ভবিষ্যতে Laravel lang/bn.json) */

export const DEFAULT_LABELS = {
  'brand.name': 'তাইয়্যিব বাজার',
  'brand.subtitle': 'অ্যাডমিন প্যানেল',
  'footer.copy': '© ২০২৬ তাইয়্যিব বাজার · অ্যাডমিন ড্যাশবোর্ড v1.0',
  'footer.support': 'সাপোর্ট ও সহায়িকা',
  'topbar.searchPlaceholder': 'পণ্য, অর্ডার, গ্রাহক বা পেজ খুঁজুন…',
  'topbar.quickAdd': 'দ্রুত যোগ',
  'topbar.theme': 'থিম',
  'action.save': 'সংরক্ষণ',
  'action.cancel': 'বাতিল',
  'action.delete': 'মুছুন',
  'action.edit': 'সম্পাদনা',
  'action.add': 'নতুন যোগ করুন',
  'status.active': 'সক্রিয়',
  'status.inactive': 'নিষ্ক্রিয়',
  'status.pending': 'পেন্ডিং',
  'status.confirmed': 'নিশ্চিত',
  'status.processing': 'প্রসেসিং',
  'status.shipped': 'শিপড',
  'status.delivered': 'ডেলিভারি সম্পন্ন',
  'status.cancelled': 'বাতিল',
  'status.returned': 'রিটার্নড',
  'status.refunded': 'রিফান্ডেড',
  'status.paid': 'পরিশোধিত',
  'status.unpaid': 'অপরিশোধিত',
};

let customLabels = {};

export function setCustomLabels(labels = {}) {
  customLabels = { ...labels };
}

export function getCustomLabels() {
  return { ...DEFAULT_LABELS, ...customLabels };
}

export function t(key, fallback = '') {
  if (Object.prototype.hasOwnProperty.call(customLabels, key) && customLabels[key] !== '') {
    return customLabels[key];
  }
  if (Object.prototype.hasOwnProperty.call(DEFAULT_LABELS, key)) {
    return DEFAULT_LABELS[key];
  }
  return fallback || key;
}

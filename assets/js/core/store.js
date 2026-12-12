/* কেন্দ্রীয় স্টেট ও localStorage পার্সিস্টেন্স (সেশনের ভেতরে মক CRUD পরিবর্তন ধরে রাখে) */

const PREFIX = 'tb_admin_';
const memoryCache = new Map();
const listeners = new Map();

export const store = {
  get(key, fallback = null) {
    if (memoryCache.has(key)) return memoryCache.get(key);
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        memoryCache.set(key, parsed);
        return parsed;
      }
    } catch (e) {
      // স্টোরেজ না থাকলে মেমোরি ফলব্যাক
    }
    return fallback;
  },

  set(key, value) {
    memoryCache.set(key, value);
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (e) {
      // কোটা পূর্ণ হলে নীরব ফলব্যাক
    }
    this.emit(key, value);
    return value;
  },

  remove(key) {
    memoryCache.delete(key);
    try {
      localStorage.removeItem(PREFIX + key);
    } catch (e) {}
    this.emit(key, null);
  },

  on(key, fn) {
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key).add(fn);
    return () => listeners.get(key)?.delete(fn);
  },

  emit(key, value) {
    listeners.get(key)?.forEach((fn) => {
      try {
        fn(value);
      } catch (err) {
        console.error('Store listener error:', err);
      }
    });
  },
};

/* অসংরক্ষিত ফর্ম পরিবর্তনের গার্ড */
let dirtyFlag = false;
export function setUnsavedChanges(isDirty) {
  dirtyFlag = Boolean(isDirty);
}
export function hasUnsavedChanges() {
  return dirtyFlag;
}

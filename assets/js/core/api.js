/* ডেটা লেয়ার: সব পেজ শুধু এই api.js দিয়ে ডেটা নেবে (MODE = 'mock' → 'live' করলেই Laravel API) */

import { store } from './store.js';

export const MODE = 'mock';
const BASE_DATA_URL = './data';
const BASE_API_URL = '/api';

const jsonCache = new Map();

async function loadResource(resource) {
  const cached = store.get(`res_${resource}`);
  if (cached !== null) return cached;

  if (jsonCache.has(resource)) return jsonCache.get(resource);

  const promise = fetch(`${BASE_DATA_URL}/${resource}.json`)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      store.set(`res_${resource}`, data);
      return data;
    })
    .catch((err) => {
      jsonCache.delete(resource);
      console.warn(`Mock data missing for "${resource}":`, err.message);
      return [];
    });

  jsonCache.set(resource, promise);
  return promise;
}

const http = {
  async request(method, url, body = null) {
    const opts = {
      method,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    };
    if (body !== null) opts.body = JSON.stringify(body);
    const res = await fetch(url, opts);
    if (!res.ok) throw new Error(`API ত্রুটি (${res.status})`);
    return res.json();
  },
  get: (url, params) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return http.request('GET', url + qs);
  },
  post: (url, data) => http.request('POST', url, data),
  put: (url, data) => http.request('PUT', url, data),
  delete: (url) => http.request('DELETE', url),
};

const mock = {
  async list(resource, params = {}) {
    const data = await loadResource(resource);
    if (!Array.isArray(data)) return data;
    let items = [...data];
    if (params.q) {
      const q = String(params.q).trim().toLowerCase();
      items = items.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
    }
    if (params.filter && typeof params.filter === 'object') {
      Object.entries(params.filter).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined && v !== 'all') {
          items = items.filter((item) => String(item[k]) === String(v));
        }
      });
    }
    return items;
  },

  async get(resource, id) {
    const data = await loadResource(resource);
    if (!Array.isArray(data)) return data;
    return data.find((item) => String(item.id) === String(id)) || null;
  },

  async create(resource, payload) {
    const data = await loadResource(resource);
    if (!Array.isArray(data)) {
      const updated = { ...data, ...payload };
      store.set(`res_${resource}`, updated);
      return updated;
    }
    const maxId = data.reduce((m, x) => (typeof x.id === 'number' && x.id > m ? x.id : m), 0);
    const now = new Date().toISOString();
    const record = {
      id: payload.id ?? maxId + 1,
      ...payload,
      created_at: payload.created_at || now,
      updated_at: now,
    };
    const next = [record, ...data];
    store.set(`res_${resource}`, next);
    return record;
  },

  async update(resource, id, payload) {
    const data = await loadResource(resource);
    if (!Array.isArray(data)) {
      const updated = { ...data, ...payload };
      store.set(`res_${resource}`, updated);
      return updated;
    }
    const now = new Date().toISOString();
    let updatedItem = null;
    const next = data.map((item) => {
      if (String(item.id) === String(id)) {
        updatedItem = { ...item, ...payload, updated_at: now };
        return updatedItem;
      }
      return item;
    });
    store.set(`res_${resource}`, next);
    return updatedItem;
  },

  async replaceAll(resource, data) {
    store.set(`res_${resource}`, data);
    return data;
  },

  async remove(resource, id) {
    const data = await loadResource(resource);
    if (!Array.isArray(data)) return false;
    const next = data.filter((item) => String(item.id) !== String(id));
    store.set(`res_${resource}`, next);
    return true;
  },
};

export const api = {
  list: (res, params) => (MODE === 'mock' ? mock.list(res, params) : http.get(`${BASE_API_URL}/${res}`, params)),
  get: (res, id) => (MODE === 'mock' ? mock.get(res, id) : http.get(`${BASE_API_URL}/${res}/${id}`)),
  create: (res, data) => (MODE === 'mock' ? mock.create(res, data) : http.post(`${BASE_API_URL}/${res}`, data)),
  update: (res, id, data) => (MODE === 'mock' ? mock.update(res, id, data) : http.put(`${BASE_API_URL}/${res}/${id}`, data)),
  replaceAll: (res, data) => (MODE === 'mock' ? mock.replaceAll(res, data) : http.put(`${BASE_API_URL}/${res}`, data)),
  remove: (res, id) => (MODE === 'mock' ? mock.remove(res, id) : http.delete(`${BASE_API_URL}/${res}/${id}`)),
};

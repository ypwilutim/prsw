// PERSAWI 2026 Media Center - Frontend Config (Standalone Version)
const APP_VERSION = "20261212b";
const API_URL = "/api";

// Bersihkan cache lama saat versi frontend naik
(function syncStandaloneCacheVersion() {
  if (typeof window === 'undefined') return;
  try {
    const prevVersion = localStorage.getItem('persawi_standalone_version');
    if (prevVersion !== APP_VERSION) {
      [
        'persawi_public_media_v1',
        'persawi_public_stats_v1',
        'persawi_public_media_v2',
        'persawi_public_stats_v2',
        'persawi_public_media_v3',
        'persawi_public_stats_v3'
      ].forEach(function (key) {
        localStorage.removeItem(key);
      });
      localStorage.setItem('persawi_standalone_version', APP_VERSION);
    }
  } catch (e) {}
})();

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('persawi_user') || 'null');
  } catch (e) {
    return null;
  }
}

function getStoredToken() {
  return localStorage.getItem('persawi_token') || '';
}

function saveSession(user, token) {
  localStorage.setItem('persawi_user', JSON.stringify(user));
  localStorage.setItem('persawi_token', token || '');
}

function clearSession() {
  localStorage.removeItem('persawi_user');
  localStorage.removeItem('persawi_token');
}

// Generic request helper
async function apiRequest(endpoint, options = {}) {
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : '/' + endpoint;
  const url = new URL(API_URL + normalizedEndpoint, window.location.origin);
  const method = (options.method || 'GET').toUpperCase();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const token = getStoredToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;

  const fetchOptions = {
    ...options,
    method,
    headers
  };

  if (method === 'GET' && !fetchOptions.cache) {
    fetchOptions.cache = 'no-store';
  }

  const res = await fetch(url.toString(), fetchOptions);
  return res.json();
}

// Auth API
async function apiLogin(username, password) {
  return apiRequest('/login', {
    method: 'POST',
    body: JSON.stringify({ username, password })
  });
}

async function apiRegister(nama, unit, telepon) {
  return apiRequest('/register', {
    method: 'POST',
    body: JSON.stringify({ nama, unit, telepon })
  });
}

async function apiVerifySession() {
  return apiRequest('/verify', { method: 'GET' });
}

async function apiChangePassword(oldPassword, newPassword) {
  return apiRequest('/change-password', {
    method: 'POST',
    body: JSON.stringify({ oldPassword, newPassword })
  });
}

// Media API
async function apiGetMedia(params = {}) {
  const query = new URLSearchParams(params).toString();
  return apiRequest('/media' + (query ? '?' + query : ''), { method: 'GET' });
}

async function apiUploadMedia(formData) {
  const url = new URL(API_URL + '/media/upload', window.location.origin);
  const headers = {};
  const token = getStoredToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;

  const res = await fetch(url.toString(), {
    method: 'POST',
    headers,
    body: formData
  });
  return res.json();
}

async function apiDeleteMedia(id) {
  return apiRequest('/media/' + id, { method: 'DELETE' });
}

// Rundown API
async function apiGetRundown() {
  return apiRequest('/rundown', { method: 'GET' });
}

async function apiCreateRundown(data) {
  return apiRequest('/rundown', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

async function apiDeleteRundown(id) {
  return apiRequest('/rundown/' + id, { method: 'DELETE' });
}

async function apiGetMyProgress() {
  return apiRequest('/my-progress', { method: 'GET' });
}

async function apiGetTaskProgress() {
  return apiRequest('/task-progress', { method: 'GET' });
}

// Admin API
async function apiGetUsers() {
  return apiRequest('/users', { method: 'GET' });
}

async function apiCreateUser(data) {
  return apiRequest('/users', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

async function apiUpdateConfig(configs) {
  return apiRequest('/config', {
    method: 'PUT',
    body: JSON.stringify({ configs })
  });
}

async function apiGetSekolah() {
  return apiRequest('/sekolah', { method: 'GET' });
}

async function apiGetConfig() {
  return apiRequest('/config', { method: 'GET' });
}

// Legacy compatibility - keep old functions but map to new ones
async function apiGet(action, params) {
  const [baseAction, queryString] = String(action || '').split('?');
  const queryParams = queryString ? Object.fromEntries(new URLSearchParams(queryString)) : {};
  const mergedParams = { ...params, ...queryParams };

  const actionMap = {
    'media': () => apiGetMedia(mergedParams),
    'getMedia': () => apiGetMedia(mergedParams),
    'getRundown': () => apiGetRundown(),
    'rundown': () => apiGetRundown(),
    'verifySession': () => apiVerifySession(),
    'getMyProgress': () => apiGetMyProgress(),
    'my-progress': () => apiGetMyProgress(),
    'task-progress': () => apiGetTaskProgress(),
    'getTaskProgress': () => apiGetTaskProgress(),
    'users': () => apiGetUsers(),
    'getUsers': () => apiGetUsers(),
    'getConfig': () => apiGetConfig(),
    'getSekolah': () => apiGetSekolah(),
    'getCompetitions': () => apiGetCompetitions(),
    'getRegistrations': () => apiGetRegistrations(mergedParams),
    'ping': () => apiRequest('/ping', { method: 'GET' })
  };

  if (actionMap[baseAction]) return actionMap[baseAction]();
  throw new Error('Unknown action: ' + baseAction);
}

async function apiGetCompetitions() {
  return apiRequest('/competitions', { method: 'GET' });
}

async function apiGetRegistrations(params = {}) {
  const query = new URLSearchParams(params).toString();
  return apiRequest('/registrations' + (query ? '?' + query : ''), { method: 'GET' });
}

async function apiPost(payload) {
  const { action, endpoint, ...data } = payload || {};

  if (endpoint) {
    if (endpoint === 'rundown') {
      if (action === 'create') return apiCreateRundown(data);
      if (action === 'delete') return apiDeleteRundown(data.id);
    }
    if (endpoint === 'media') {
      if (action === 'delete') return apiDeleteMedia(data.id);
    }
    if (endpoint === 'users') {
      if (action === 'create') return apiCreateUser(data);
    }
    if (endpoint === 'config') {
      if (action === 'update') return apiUpdateConfig(data.configs);
    }
    throw new Error('Unknown endpoint/action: ' + endpoint + '/' + action);
  }

  const actionMap = {
    'login': () => apiLogin(data.username, data.password),
    'register': () => apiRegister(data.nama, data.unit, data.telepon),
    'registerMedia': () => apiRegister(data.nama, data.unit, data.telepon),
    'change-password': () => apiChangePassword(data.oldPassword, data.newPassword),
    'changePassword': () => apiChangePassword(data.oldPassword, data.newPassword),
    'addRundown': () => apiCreateRundown(data),
    'deleteRundown': () => apiDeleteRundown(data.id),
    'addUser': () => apiCreateUser(data),
    'updateConfig': () => apiUpdateConfig(data.configs),
    'deleteMedia': () => apiDeleteMedia(data.id)
  };

  if (actionMap[action]) return actionMap[action]();
  throw new Error('Unknown action: ' + action);
}

const DEFAULT_SITE_CONFIG = {
  EVENT_NAME: "PERSAWI 2026",
  EVENT_SUBTITLE: "Perkemahan Santri Wahdah Islamiyah",
  EVENT_SLOGAN: "Tunas Muda Berjiwa Rabbani Menuju Luwu Timur Juara",
  SEKOLAH: "SDIT Insan Rabbani Malili",
  MAX_FILE_MB: "5120"
};

async function loadSiteConfig() {
  let config = {};
  try {
    const result = await apiGetConfig();
    if (result.status === 'success') {
      config = result.config || {};
    }
  } catch (e) {
    console.error("Gagal memuat config:", e);
  }

  const merged = Object.assign({}, DEFAULT_SITE_CONFIG, config);
  const maxMb = parseInt(merged.MAX_FILE_MB, 10);
  merged.MAX_FILE_MB = String(Math.min(Number.isFinite(maxMb) && maxMb > 0 ? maxMb : 5120, 5120));
  return merged;
}

function parseSekolah(value) {
  return String(value == null ? '' : value)
    .split(/[\n,]+/)
    .map(item => item.trim())
    .filter(Boolean);
}

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char];
  });
}

function safeUrl(value) {
  const url = String(value || '');
  return /^https?:\/\//i.test(url) ? url : '#';
}

const HARI_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const BULAN_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function formatTanggalID(tanggal) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tanggal || ''));
  if (!match) return tanggal || '-';
  const date = new Date(String(tanggal) + 'T00:00:00Z');
  return HARI_ID[date.getUTCDay()] + ', ' + Number(match[3]) + ' ' + BULAN_ID[Number(match[2]) - 1] + ' ' + match[1];
}

function formatJam(jam) {
  return jam ? String(jam) + ' WITA' : '-';
}

function isTaskOverdue(tanggal, jam) {
  if (!tanggal || !jam) return false;
  const due = new Date(String(tanggal) + 'T' + String(jam) + ':00');
  return due.getTime() < Date.now();
}

// Service Worker auto-update jika sw.js digunakan
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    navigator.serviceWorker.register('sw.js?v=' + encodeURIComponent(APP_VERSION))
      .then(function (reg) {
        reg.update().catch(function () {});
        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        reg.addEventListener('updatefound', function () {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', function () {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              newWorker.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      })
      .catch(function () {});
  });
}
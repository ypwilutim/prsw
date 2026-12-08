// PERSAWI 2026 Media Center - Frontend Config (Standalone Version)
const API_URL = "/api";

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
  const url = new URL(API_URL + endpoint, window.location.origin);
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const token = getStoredToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;

  const res = await fetch(url.toString(), { ...options, headers });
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
    // Map old actions to new endpoints
    const actionMap = {
      'media': () => apiGetMedia(params),
      'getMedia': () => apiGetMedia(params),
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
      'getRegistrations': () => apiGetRegistrations(params),
      'ping': () => apiRequest('/ping', { method: 'GET' })
    };
    
    if (actionMap[action]) return actionMap[action]();
    throw new Error('Unknown action: ' + action);
  }

async function apiGetCompetitions() {
  return apiRequest('/competitions', { method: 'GET' });
}

async function apiGetRegistrations(params = {}) {
  const query = new URLSearchParams(params).toString();
  return apiRequest('/registrations' + (query ? '?' + query : ''), { method: 'GET' });
}

  async function apiPost(payload) {
    const { action, endpoint, ...data } = payload;

    // Handle legacy format with endpoint property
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
  SEKOLAH: "TKIT WAHDAH ISLAMIYAH 01 TOMONI, TKIT WAHDAH ISLAMIYAH 02 MALILI, TKIT WAHDAH ISLAMIYAH 03 WASUPONDA, TKIT WAHDAH ISLAMIYAH 04 KALAENA, TKIT WAHDAH ISLAMIYAH 05 BURAU, TKIT WAHDAH ISLAMIYAH 06 WOTU, TKIT WAHDAH ISLAMIYAH 07 MANGKUTANA, TKIT WAHDAH ISLAMIYAH 08 TOWUTI, TKIT RABBANI SOROWAKO, SDIT INSAN RABBANI, SDIT QURANI WAHDAH ISLAMIYAH 03 SOROWAKO, SDIT WAHDAH ISLAMIYAH 02 TOMONI, SDIT WAHDAH ISLAMIYAH 04 BURAU, SDIT WAHDAH ISLAMIYAH 05 KALAENA, SDIT WAHDAH ISLAMIYAH 06 WASUPONDA, SDIT WAHDAH ISLAMIYAH 07 WOTU, SDIT WAHDAH ISLAMIYAH 08 TOWUTI, SDIT WAHDAH ISLAMIYAH 09 MANGKUTANA, SMPIT WAHDAH ISLAMIYAH 01 MALILI, SMPIT WAHDAH ISLAMIYAH 02 KALAENA, SMAIT WAHDAH ISLAMIYAH 01 TOMONI, PONDOK PESANTREN INFORMATIKA DAN BAHASA WAHDAH ISLAMIYAH, PPTQ Malili, PPTQ SALMAN ALFARISI PUTRA, PPTQ Sorowako",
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
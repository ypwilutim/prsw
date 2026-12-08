const { pool } = require('../config/db');

const CONFIG_KEYS = [
  'FOLDER_ID',
  'EVENT_NAME',
  'EVENT_SUBTITLE',
  'EVENT_SLOGAN',
  'SEKOLAH',
  'USER_COUNTER',
  'MAX_FILE_MB',
  'MAX_R2_MB'
];

async function getAllConfig() {
  const [rows] = await pool.execute('SELECT config_key, config_value FROM config');
  const config = {};
  rows.forEach(row => {
    config[row.config_key] = row.config_value;
  });
  return config;
}

async function getConfig(key) {
  const [rows] = await pool.execute('SELECT config_value FROM config WHERE config_key = ?', [key]);
  return rows.length > 0 ? rows[0].config_value : null;
}

async function setConfig(key, value) {
  await pool.execute(
    'INSERT INTO config (config_key, config_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE config_value = ?',
    [key, value, value]
  );
}

async function updateConfig(configs) {
  const updates = {};
  for (const key of CONFIG_KEYS) {
    if (Object.prototype.hasOwnProperty.call(configs, key)) {
      updates[key] = String(configs[key] == null ? '' : configs[key]).trim();
    }
  }
  
  for (const [key, value] of Object.entries(updates)) {
    await setConfig(key, value);
  }
  
  return updates;
}

async function getNextUserId() {
  const current = parseInt(await getConfig('USER_COUNTER') || '0', 10);
  const next = Number.isFinite(current) && current >= 0 ? current + 1 : 1;
  await setConfig('USER_COUNTER', String(next));
  return next;
}

function generateRegistrationUsername(nama, id) {
  const firstName = String(nama || '').trim().split(/\s+/)[0] || 'USER';
  const slug = firstName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20) || 'USER';
  return `${slug}_${id}`;
}

function normalizePhone(value) {
  const phone = String(value || '').replace(/[^0-9+]/g, '');
  if (/^\+?62/.test(phone)) {
    return '+' + phone.replace(/^\+/, '');
  }
  if (/^0/.test(phone)) {
    return '+62' + phone.slice(1);
  }
  return '';
}

function parseSekolah(value) {
  return String(value == null ? '' : value)
    .split(/[\n,]+/)
    .map(item => item.trim())
    .filter(Boolean);
}

module.exports = {
  getAllConfig,
  getConfig,
  setConfig,
  updateConfig,
  getNextUserId,
  generateRegistrationUsername,
  normalizePhone,
  parseSekolah,
  CONFIG_KEYS
};
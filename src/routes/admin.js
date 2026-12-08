const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { authMiddleware } = require('../utils/auth');
const { updateConfig, getAllConfig, parseSekolah } = require('../utils/config');

// Get users (admin only)
router.get('/users', authMiddleware(['admin']), async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT username, role, unit, nama, telepon FROM users ORDER BY role DESC, unit, username'
    );
    
    const users = rows.map(row => ({
      username: row.username,
      role: row.role,
      unit: row.unit,
      nama: row.nama,
      telepon: row.telepon
    }));
    
    res.json({ status: 'success', users });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Add user (admin only)
router.post('/users', authMiddleware(['admin']), async (req, res) => {
  try {
    const { username, password, role, unit, nama, telepon } = req.body;
    
    if (!username || !password || !unit || !nama) {
      return res.json({ status: 'error', message: 'Username, password, unit, dan nama wajib diisi.' });
    }
    
    const [existing] = await pool.execute('SELECT username FROM users WHERE LOWER(username) = LOWER(?)', [username]);
    if (existing.length > 0) {
      return res.json({ status: 'error', message: 'Username sudah digunakan.' });
    }
    
    const passwordHash = await bcrypt.hash(password, 10);
    const finalRole = role === 'admin' ? 'admin' : 'media';
    
    await pool.execute(
      'INSERT INTO users (username, password_hash, role, unit, nama, telepon) VALUES (?, ?, ?, ?, ?, ?)',
      [username, passwordHash, finalRole, unit, nama, telepon || '']
    );
    
    res.json({ status: 'success', message: 'User berhasil ditambahkan' });
  } catch (error) {
    console.error('Add user error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Update config (admin only)
router.put('/config', authMiddleware(['admin']), async (req, res) => {
  try {
    const { configs } = req.body;
    const input = configs || {};
    const updates = {};
    
    const CONFIG_KEYS = ['FOLDER_ID', 'EVENT_NAME', 'EVENT_SUBTITLE', 'EVENT_SLOGAN', 'SEKOLAH', 'USER_COUNTER', 'MAX_FILE_MB', 'MAX_R2_MB'];
    
    CONFIG_KEYS.forEach(key => {
      if (Object.prototype.hasOwnProperty.call(input, key)) {
        updates[key] = String(input[key] == null ? '' : input[key]).trim();
      }
    });
    
    if (updates.FOLDER_ID === 'TEMPEL_FOLDER_ID_DISINI') {
      return res.json({ status: 'error', message: 'FOLDER_ID belum diisi dengan ID folder yang benar.' });
    }
    
    if (Object.prototype.hasOwnProperty.call(updates, 'MAX_FILE_MB')) {
      const maxMb = parseInt(updates.MAX_FILE_MB, 10);
      if (!maxMb || maxMb < 1 || maxMb > 25) {
        return res.json({ status: 'error', message: 'Maksimal ukuran harus antara 1 dan 25 MB.' });
      }
      updates.MAX_FILE_MB = String(maxMb);
    }
    
    if (Object.prototype.hasOwnProperty.call(updates, 'MAX_R2_MB')) {
      const maxR2Mb = parseInt(updates.MAX_R2_MB, 10);
      if (!maxR2Mb || maxR2Mb < 1 || maxR2Mb > 5120) {
        return res.json({ status: 'error', message: 'Maksimal ukuran R2 harus antara 1 dan 5120 MB.' });
      }
      updates.MAX_R2_MB = String(maxR2Mb);
    }
    
    await updateConfig(updates);
    res.json({ status: 'success', message: 'Konfigurasi diperbarui' });
  } catch (error) {
    console.error('Update config error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Get sekolah list for registration
router.get('/sekolah', async (req, res) => {
  try {
    const config = await getAllConfig();
    const sekolahList = parseSekolah(config.SEKOLAH);
    res.json({ status: 'success', data: sekolahList });
  } catch (error) {
    console.error('Get sekolah error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Get competitions (public)
router.get('/competitions', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM competitions WHERE is_active = 1 ORDER BY kategori, nama'
    );
    res.json({ status: 'success', data: rows });
  } catch (error) {
    console.error('Get competitions error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Get competition schedule
router.get('/competition-schedule', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM competition_schedule ORDER BY tanggal, jam'
    );
    res.json({ status: 'success', data: rows });
  } catch (error) {
    console.error('Get competition schedule error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Get registrations (admin)
router.get('/registrations', authMiddleware(['admin']), async (req, res) => {
  try {
    const { status } = req.query;
    let sql = 'SELECT * FROM registrations';
    const params = [];
    
    if (status && status !== 'all') {
      sql += ' WHERE status = ?';
      params.push(status);
    }
    
    sql += ' ORDER BY created_at DESC';
    
    const [rows] = await pool.execute(sql, params);
    res.json({ status: 'success', data: rows });
  } catch (error) {
    console.error('Get registrations error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Get registration participants
router.get('/registrations/:id/participants', authMiddleware(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      'SELECT * FROM participants WHERE registration_id = ?',
      [id]
    );
    res.json({ status: 'success', data: rows });
  } catch (error) {
    console.error('Get participants error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

module.exports = router;
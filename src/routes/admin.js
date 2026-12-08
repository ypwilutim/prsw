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
    const { username, password, role, unit, nama, telepon, is_active } = req.body;
    
    if (!username || !password || !unit || !nama) {
      return res.json({ status: 'error', message: 'Username, password, unit, dan nama wajib diisi.' });
    }
    
    const [existing] = await pool.execute('SELECT username FROM users WHERE LOWER(username) = LOWER(?)', [username]);
    if (existing.length > 0) {
      return res.json({ status: 'error', message: 'Username sudah digunakan.' });
    }
    
    const passwordHash = await bcrypt.hash(password, 10);
    const validRoles = ['admin', 'media', 'pendamping', 'juri'];
    const finalRole = validRoles.includes(role) ? role : 'media';
    
    await pool.execute(
      'INSERT INTO users (username, password_hash, role, unit, nama, telepon, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [username, passwordHash, finalRole, unit, nama, telepon || '', is_active ? 1 : 1]
    );
    
    res.json({ status: 'success', message: 'User berhasil ditambahkan' });
  } catch (error) {
    console.error('Add user error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Update user (admin only)
router.put('/users/:id', authMiddleware(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { unit, nama, username, telepon, password, role, is_active } = req.body;
    
    if (!unit || !nama || !username) {
      return res.json({ status: 'error', message: 'Unit, nama, dan username wajib diisi.' });
    }
    
    // Check if username already taken by another user
    const [existing] = await pool.execute('SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND id != ?', [username, id]);
    if (existing.length > 0) {
      return res.json({ status: 'error', message: 'Username sudah digunakan.' });
    }
    
    // Validate role
    const validRoles = ['admin', 'media', 'pendamping', 'juri'];
    const finalRole = validRoles.includes(role) ? role : 'media';
    
    let query = 'UPDATE users SET unit = ?, nama = ?, username = ?, telepon = ?, role = ?, is_active = ? WHERE id = ?';
    let params = [unit, nama, username, telepon || '', finalRole, is_active ? 1 : 0, id];
    
    if (password) {
      const passwordHash = await bcrypt.hash(password, 10);
      query = 'UPDATE users SET unit = ?, nama = ?, username = ?, telepon = ?, role = ?, is_active = ?, password_hash = ? WHERE id = ?';
      params = [unit, nama, username, telepon || '', finalRole, is_active ? 1 : 0, passwordHash, id];
    }
    
    const [result] = await pool.execute(query, params);
    
    if (result.affectedRows === 0) {
      return res.json({ status: 'error', message: 'User tidak ditemukan.' });
    }
    
    res.json({ status: 'success', message: 'User berhasil diperbarui' });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Delete user (admin only)
router.delete('/users/:id', authMiddleware(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    
    // Prevent deleting self
    if (req.user.id === parseInt(id)) {
      return res.json({ status: 'error', message: 'Tidak bisa menghapus akun sendiri.' });
    }
    
    const [result] = await pool.execute('DELETE FROM users WHERE id = ?', [id]);
    
    if (result.affectedRows === 0) {
      return res.json({ status: 'error', message: 'User tidak ditemukan.' });
    }
    
    res.json({ status: 'success', message: 'User berhasil dihapus' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Update rundown (admin only)
router.put('/rundown/:id', authMiddleware(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { tanggal, jam, judul, kategori, lokasi, keterangan } = req.body;
    
    if (!tanggal || !jam || !judul || !kategori) {
      return res.json({ status: 'error', message: 'Tanggal, jam, judul, dan kategori wajib diisi.' });
    }
    
    const [result] = await pool.execute(
      'UPDATE rundown SET tanggal = ?, jam = ?, judul = ?, kategori = ?, lokasi = ?, keterangan = ? WHERE id = ?',
      [tanggal, jam, judul, kategori, lokasi || '', keterangan || '', id]
    );
    
    if (result.affectedRows === 0) {
      return res.json({ status: 'error', message: 'Rundown tidak ditemukan.' });
    }
    
    res.json({ status: 'success', message: 'Rundown berhasil diperbarui' });
  } catch (error) {
    console.error('Update rundown error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Delete rundown (admin only)
router.delete('/rundown/:id', authMiddleware(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    
    // Delete related task progress
    await pool.execute('DELETE FROM task_progress WHERE task_id = ?', [id]);
    
    const [result] = await pool.execute('DELETE FROM rundown WHERE id = ?', [id]);
    
    if (result.affectedRows === 0) {
      return res.json({ status: 'error', message: 'Rundown tidak ditemukan.' });
    }
    
    res.json({ status: 'success', message: 'Rundown berhasil dihapus' });
  } catch (error) {
    console.error('Delete rundown error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Update config (admin only)
router.put('/config', authMiddleware(['admin']), async (req, res) => {
  try {
    const { configs } = req.body;
    const input = configs || {};
    const updates = {};
    
    const CONFIG_KEYS = ['FOLDER_ID', 'EVENT_NAME', 'EVENT_SUBTITLE', 'EVENT_SLOGAN', 'SEKOLAH', 'USER_COUNTER', 'MAX_FILE_MB', 'MAX_R2_MB', 'MAX_FILE_MB_PENDAFTARAN', 'PENDAFTARAN_DEADLINE', 'PENDAFTARAN_ENABLED'];
    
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
      if (!maxMb || maxMb < 1 || maxMb > 5120) {
        return res.json({ status: 'error', message: 'Maksimal ukuran harus antara 1 dan 5120 MB.' });
      }
      updates.MAX_FILE_MB = String(maxMb);
    }
    
    if (Object.prototype.hasOwnProperty.call(updates, 'MAX_FILE_MB_PENDAFTARAN')) {
      const maxMb = parseInt(updates.MAX_FILE_MB_PENDAFTARAN, 10);
      if (!maxMb || maxMb < 1 || maxMb > 100) {
        return res.json({ status: 'error', message: 'Maksimal ukuran pendaftaran harus antara 1 dan 100 MB.' });
      }
      updates.MAX_FILE_MB_PENDAFTARAN = String(maxMb);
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
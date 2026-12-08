const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { generateToken, verifyPassword } = require('../utils/auth');
const { authMiddleware } = require('../utils/auth');
const { getAllConfig, getNextUserId, generateRegistrationUsername, normalizePhone, updateConfig } = require('../utils/config');

// Login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const inputUser = String(username == null ? '' : username).trim();
    const inputPass = String(password == null ? '' : password);
    const inputPhone = normalizePhone(inputUser);

    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE username = ? OR (telepon IS NOT NULL AND REPLACE(telepon, "+", "") = ?)',
      [inputUser, inputPhone.replace('+', '')]
    );

    for (const row of rows) {
      const rowUser = String(row.username).trim();
      const rowPhone = normalizePhone(row.telepon || rowUser);
      const matchesUser = rowUser === inputUser || (inputPhone && rowPhone && rowPhone === inputPhone);
      
      if (matchesUser) {
        const valid = await verifyPassword(inputPass, row);
        if (valid) {
          const user = {
            id: row.id,
            username: row.username,
            role: row.role,
            unit: row.unit,
            nama: row.nama
          };
          return res.json({
            status: 'success',
            token: generateToken(user),
            user
          });
        }
      }
    }

    res.json({ status: 'error', message: 'Username atau Password salah!' });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Verify session
router.get('/verify', authMiddleware(['media', 'admin']), async (req, res) => {
  try {
    // Token is verified by auth middleware
    res.json({
      status: 'success',
      user: {
        username: req.user.u,
        role: req.user.r,
        unit: req.user.un,
        nama: req.user.n
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Change password
router.post('/change-password', authMiddleware(['media', 'admin']), async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const username = req.user.u;

    if (!newPassword || newPassword.length < 6) {
      return res.json({ status: 'error', message: 'Password baru minimal 6 karakter.' });
    }

    const [rows] = await pool.execute('SELECT * FROM users WHERE username = ?', [username]);
    if (rows.length === 0) {
      return res.json({ status: 'error', message: 'User tidak ditemukan.' });
    }

    const valid = await verifyPassword(oldPassword, rows[0]);
    if (!valid) {
      return res.json({ status: 'error', message: 'Password lama salah.' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.execute('UPDATE users SET password_hash = ?, password_salt = "", password_algo = "" WHERE username = ?', [newHash, username]);

    res.json({ status: 'success', message: 'Password berhasil diubah.' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Register media (public)
router.post('/register', async (req, res) => {
  try {
    const { nama, unit, telepon } = req.body;
    const namaTrim = String(nama == null ? '' : nama).trim();
    const unitTrim = String(unit == null ? '' : unit).trim();
    const teleponTrim = String(telepon == null ? '' : telepon).trim();

    if (!namaTrim || !unitTrim || !teleponTrim) {
      return res.json({ status: 'error', message: 'Nama, asal sekolah, dan nomor telepon wajib diisi.' });
    }

    const normalizedPhone = normalizePhone(teleponTrim);
    if (!normalizedPhone || !/^\+628\d{7,12}$/.test(normalizedPhone)) {
      return res.json({ status: 'error', message: 'Nomor telepon tidak valid. Gunakan nomor Indonesia, contoh 081234567890.' });
    }

    // Check if unit already registered
    const [existingUnit] = await pool.execute(
      'SELECT unit FROM users WHERE role = "media" AND LOWER(unit) = LOWER(?)',
      [unitTrim]
    );
    if (existingUnit.length > 0) {
      return res.json({ status: 'error', message: `Unit ${existingUnit[0].unit} sudah terdaftar. Silakan login atau hubungi admin.` });
    }

    // Check if phone already registered
    const [existingPhone] = await pool.execute(
      'SELECT telepon FROM users WHERE telepon = ?',
      [normalizedPhone]
    );
    if (existingPhone.length > 0) {
      return res.json({ status: 'error', message: `Nomor ${existingPhone[0].telepon} sudah terdaftar.` });
    }

    // Generate username
    const userId = await getNextUserId();
    let username = generateRegistrationUsername(namaTrim, userId);
    
    // Ensure unique username
    let attempts = 0;
    while (attempts < 10) {
      const [existing] = await pool.execute('SELECT username FROM users WHERE LOWER(username) = LOWER(?)', [username]);
      if (existing.length === 0) break;
      const newId = await getNextUserId();
      username = generateRegistrationUsername(namaTrim, newId);
      attempts++;
    }

    const password = 'persawi2026';
    const passwordHash = await bcrypt.hash(password, 10);

    await pool.execute(
      'INSERT INTO users (username, password_hash, role, unit, nama, telepon) VALUES (?, ?, ?, ?, ?, ?)',
      [username, passwordHash, 'media', unitTrim, namaTrim, normalizedPhone]
    );

    // Add new unit to SEKOLAH config if not already present
    const config = await getAllConfig();
    const sekolahList = config.SEKOLAH ? config.SEKOLAH.split(/[\n,]+/).map(s => s.trim()).filter(Boolean) : [];
    if (!sekolahList.some(s => s.toLowerCase() === unitTrim.toLowerCase())) {
      sekolahList.push(unitTrim);
      await updateConfig({ SEKOLAH: sekolahList.join(', ') });
    }

    res.json({
      status: 'success',
      message: 'Pendaftaran berhasil',
      user: { username, password, unit: unitTrim, nama: namaTrim, telepon: normalizedPhone }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Get config (public)
router.get('/config', async (req, res) => {
  try {
    const config = await getAllConfig();
    res.json({ status: 'success', config });
  } catch (error) {
    console.error('Get config error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Ping
router.get('/ping', (req, res) => {
  res.json({ status: 'ok', version: '2.0.0', build: 'standalone' });
});

module.exports = router;
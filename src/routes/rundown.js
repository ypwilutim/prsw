const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');
const { authMiddleware } = require('../utils/auth');

// Get rundown
router.get('/rundown', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM rundown ORDER BY tanggal, jam'
    );
    
    const data = rows.map(row => ({
      id: row.id,
      tanggal: row.tanggal,
      jam: row.jam,
      judul: row.judul,
      kategori: row.kategori,
      lokasi: row.lokasi,
      keterangan: row.keterangan,
      created_at: row.created_at
    }));
    
    res.json({ status: 'success', data });
  } catch (error) {
    console.error('Get rundown error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Add rundown (admin only)
router.post('/rundown', authMiddleware(['admin']), async (req, res) => {
  try {
    const { tanggal, jam, judul, kategori, lokasi, keterangan } = req.body;
    
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
      return res.json({ status: 'error', message: 'Tanggal harus format YYYY-MM-DD.' });
    }
    if (!/^\d{2}:\d{2}$/.test(jam)) {
      return res.json({ status: 'error', message: 'Jam harus format HH:MM.' });
    }
    if (!judul || !judul.trim()) {
      return res.json({ status: 'error', message: 'Judul tugas wajib diisi.' });
    }
    
    const id = `RUN-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const now = new Date();
    
    await pool.execute(
      'INSERT INTO rundown (id, tanggal, jam, judul, kategori, lokasi, keterangan, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, tanggal, jam, judul.trim(), kategori || 'Candid_Lainnya', lokasi || '', keterangan || '', now]
    );
    
    // Create task_progress entries for all media units
    const [units] = await pool.execute(
      'SELECT DISTINCT unit FROM users WHERE role = "media" AND unit IS NOT NULL AND unit != ""'
    );
    
    for (const u of units) {
      await pool.execute(
        'INSERT IGNORE INTO task_progress (task_id, unit, status) VALUES (?, ?, "Belum")',
        [id, u.unit]
      );
    }
    
    res.json({
      status: 'success',
      message: 'Rundown berhasil ditambahkan',
      data: { id, tanggal, jam, judul: judul.trim(), kategori: kategori || 'Candid_Lainnya', lokasi: lokasi || '', keterangan: keterangan || '' }
    });
  } catch (error) {
    console.error('Add rundown error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Delete rundown (admin only)
router.delete('/rundown/:id', authMiddleware(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    
    const [result] = await pool.execute('DELETE FROM rundown WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.json({ status: 'error', message: 'Rundown tidak ditemukan.' });
    }
    
    // Delete related task progress
    await pool.execute('DELETE FROM task_progress WHERE task_id = ?', [id]);
    
    res.json({ status: 'success', message: 'Rundown dihapus' });
  } catch (error) {
    console.error('Delete rundown error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Get my progress (media user)
router.get('/my-progress', authMiddleware(['media', 'admin']), async (req, res) => {
  try {
    const unit = req.user.un;
    
    // Get all rundown tasks
    const [tasks] = await pool.execute('SELECT * FROM rundown ORDER BY tanggal, jam');
    
    // Get progress for this unit
    const [progressRows] = await pool.execute(
      'SELECT * FROM task_progress WHERE unit = ?',
      [unit]
    );
    
    const progressMap = {};
    progressRows.forEach(row => {
      progressMap[row.task_id] = row;
    });
    
    const data = tasks.map(task => {
      const row = progressMap[task.id];
      return {
        ...task,
        status: row ? row.status : 'Belum',
        completed_at: row ? row.completed_at : '',
        media_id: row ? row.media_id : ''
      };
    });
    
    const completed = data.filter(task => task.status === 'Selesai').length;
    const total = data.length;
    const percent = total ? Math.round((completed / total) * 100) : 0;
    
    res.json({
      status: 'success',
      data,
      summary: { unit, total, completed, percent }
    });
  } catch (error) {
    console.error('Get my progress error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Get task progress (admin)
router.get('/task-progress', authMiddleware(['admin']), async (req, res) => {
  try {
    const [tasks] = await pool.execute('SELECT * FROM rundown ORDER BY tanggal, jam');
    const [units] = await pool.execute('SELECT DISTINCT unit FROM users WHERE role = "media" AND unit IS NOT NULL AND unit != ""');
    const [progressRows] = await pool.execute('SELECT * FROM task_progress WHERE status = "Selesai"');
    
    const completedMap = {};
    progressRows.forEach(row => {
      if (!completedMap[row.task_id]) completedMap[row.task_id] = {};
      completedMap[row.task_id][row.unit] = true;
    });
    
    const unitList = units.map(u => u.unit);
    const data = tasks.map(task => {
      const completedUnits = completedMap[task.id] ? Object.keys(completedMap[task.id]).length : 0;
      const totalUnits = unitList.length;
      return {
        ...task,
        completed_units: completedUnits,
        total_units: totalUnits,
        percent: totalUnits ? Math.round((completedUnits / totalUnits) * 100) : 0
      };
    });
    
    const totalAssignments = tasks.length * unitList.length;
    const totalCompleted = data.reduce((sum, task) => sum + task.completed_units, 0);
    const percent = totalAssignments ? Math.round((totalCompleted / totalAssignments) * 100) : 0;
    
    res.json({
      status: 'success',
      data,
      summary: {
        total_tasks: tasks.length,
        total_units: unitList.length,
        total_assignments: totalAssignments,
        total_completed: totalCompleted,
        percent
      }
    });
  } catch (error) {
    console.error('Get task progress error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

module.exports = router;
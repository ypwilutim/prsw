const express = require('express');
const multer = require('multer');
const router = express.Router();
const { pool } = require('../config/db');
const { authMiddleware } = require('../utils/auth');
const { generateFilePath, getMimeType, getFileType, deleteFile, UPLOAD_DIR } = require('../utils/storage');
const { getAllConfig, parseSekolah } = require('../utils/config');
const path = require('path');
const fs = require('fs');

// Configure multer for memory storage (we'll write to disk ourselves)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 * 1024 } // 5GB limit
});

// Get media (with filters & pagination)
router.get('/media', async (req, res) => {
  try {
    const { unit, kategori, status, limit = '50', offset = '0', cursor } = req.query;
    
    // Validate pagination params
    const lim = Math.min(parseInt(limit, 10) || 50, 100); // max 100
    const off = parseInt(offset, 10) || 0;
    
    let sql = 'SELECT * FROM media WHERE 1=1';
    const params = [];
    
    if (unit) {
      sql += ' AND unit = ?';
      params.push(unit);
    }
    if (kategori) {
      sql += ' AND kategori = ?';
      params.push(kategori);
    }
    if (status && status !== 'all') {
      sql += ' AND status = ?';
      params.push(status);
    }
    
    // Cursor-based pagination (more efficient for large datasets)
    if (cursor) {
      sql += ' AND timestamp < ?';
      params.push(cursor);
    }
    
    sql += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
    params.push(lim, off);
    
    const [rows] = await pool.execute(sql, params);
    
    // Get rundown map for task info (cached in memory)
    const [rundownRows] = await pool.execute('SELECT id, judul, tanggal, jam FROM rundown');
    const rundownMap = {};
    rundownRows.forEach(r => {
      rundownMap[r.id] = { judul: r.judul, tanggal: r.tanggal, jam: r.jam };
    });

    // Get batch stats
    const batchIds = [...new Set(rows.map(r => r.batch_id).filter(Boolean))];
    let statsMap = {};
    if (batchIds.length > 0) {
      const placeholders = batchIds.map(() => '?').join(',');
      const [statsRows] = await pool.execute(
        `SELECT batch_id, likes, comments, views FROM album_stats WHERE batch_id IN (${placeholders})`,
        batchIds
      );
      statsRows.forEach(s => { statsMap[s.batch_id] = s; });
    }
    
    const data = rows.map(row => {
      const task = rundownMap[row.task_id] || {};
      const stats = statsMap[row.batch_id] || { likes: 0, comments: 0, views: 0 };
      const driveUrl = row.drive_url || '';
      const isExternalUrl = driveUrl.startsWith('http://') || driveUrl.startsWith('https://');
      const fileUrl = driveUrl ? (isExternalUrl ? driveUrl : `${req.protocol}://${req.get('host')}${driveUrl}`) : '';
      return {
        id: row.id,
        timestamp: row.timestamp,
        unit: row.unit,
        uploader: row.uploader,
        kategori: row.kategori,
        filename: row.filename,
        filetype: row.filetype,
        drive_url: fileUrl,
        file_id: row.file_id,
        keterangan: row.keterangan,
        task_id: row.task_id,
        batch_id: row.batch_id,
        task_judul: task.judul || '',
        task_schedule: task.tanggal && task.jam ? `${task.tanggal} ${task.jam}` : '',
        likes: stats.likes,
        comments: stats.comments,
        shares: stats.views
      };
    });
    
    // Return pagination metadata
    const nextCursor = data.length === lim ? data[data.length - 1].timestamp : null;
    const hasMore = data.length === lim;
    
    res.json({ 
      status: 'success', 
      data,
      pagination: {
        limit: lim,
        offset: off,
        nextCursor,
        hasMore,
        returned: data.length
      }
    });
  } catch (error) {
    console.error('Get media error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Like/Unlike media (by batch_id)
router.post('/media/:batchId/like', async (req, res) => {
  try {
    const { batchId } = req.params;
    const visitorId = req.headers['x-visitor-id'] || req.ip || 'anon';

    // Check if already liked
    const [existing] = await pool.execute(
      'SELECT 1 FROM likes WHERE batch_id = ? AND visitor_id = ?',
      [batchId, visitorId]
    );

    if (existing.length > 0) {
      // Unlike
      await pool.execute('DELETE FROM likes WHERE batch_id = ? AND visitor_id = ?', [batchId, visitorId]);
      await pool.execute(
        'UPDATE album_stats SET likes = GREATEST(likes - 1, 0) WHERE batch_id = ?',
        [batchId]
      );
      return res.json({ status: 'success', liked: false });
    }

    // Like
    await pool.execute(
      'INSERT INTO likes (batch_id, visitor_id) VALUES (?, ?)',
      [batchId, visitorId]
    );
    await pool.execute(
      'INSERT INTO album_stats (batch_id, likes) VALUES (?, 1) ON DUPLICATE KEY UPDATE likes = likes + 1',
      [batchId]
    );

    res.json({ status: 'success', liked: true });
  } catch (error) {
    console.error('Like error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Get like status and count
router.get('/media/:batchId/like', async (req, res) => {
  try {
    const { batchId } = req.params;
    const visitorId = req.headers['x-visitor-id'] || req.ip || 'anon';

    const [[stats]] = await pool.execute(
      'SELECT likes FROM album_stats WHERE batch_id = ?',
      [batchId]
    );

    const [[liked]] = await pool.execute(
      'SELECT 1 FROM likes WHERE batch_id = ? AND visitor_id = ?',
      [batchId, visitorId]
    );

    res.json({ status: 'success', likes: stats?.likes || 0, liked: !!liked });
  } catch (error) {
    console.error('Get like error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Upload file(s)
router.post('/media/upload', authMiddleware(['media', 'admin']), upload.array('files'), async (req, res) => {
  try {
    const config = await getAllConfig();
    const maxMb = parseInt(config.MAX_FILE_MB || '25', 10);
    const maxBytes = maxMb * 1024 * 1024;
    
    const { task_id, kategori, keterangan, batch_id, uploader } = req.body;
    const files = req.files;
    
    if (!files || files.length === 0) {
      return res.json({ status: 'error', message: 'File kosong.' });
    }
    
    // Validate file sizes
    for (const file of files) {
      if (file.size > maxBytes) {
        return res.json({ 
          status: 'error', 
          message: `File "${file.originalname}" melebihi batas ${maxMb}MB.` 
        });
      }
    }
    
    // Verify task if provided
    if (task_id) {
      const [taskRows] = await pool.execute('SELECT kategori FROM rundown WHERE id = ?', [task_id]);
      if (taskRows.length === 0) {
        return res.json({ status: 'error', message: 'Tugas rundown tidak ditemukan.' });
      }
    }
    
    const unit = req.user.un;
    const finalUploader = uploader || req.user.n;
    const finalKategori = task_id 
      ? (await pool.execute('SELECT kategori FROM rundown WHERE id = ?', [task_id]))[0][0]?.kategori 
      : (kategori || 'Candid_Lainnya');
    const finalKeterangan = keterangan || '';
    const finalBatchId = batch_id || `BATCH-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    
    if (!unit) {
      return res.json({ status: 'error', message: 'Unit pengguna tidak ditemukan.' });
    }
    
    const results = [];
    const now = new Date();
    const timestamp = now.toLocaleString('id-ID', { 
      day: '2-digit', month: '2-digit', year: 'numeric', 
      hour: '2-digit', minute: '2-digit', second: '2-digit' 
    }).replace(',', '');
    
    for (const file of files) {
      const filename = file.originalname;
      const mimeType = file.mimetype || getMimeType(filename);
      const fileType = getFileType(mimeType);
      
      const { fullPath, relativePath, url } = generateFilePath(unit, filename);
      
      // Write file to disk
      fs.writeFileSync(fullPath, file.buffer);
      
      const id = `MED-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      
      await pool.execute(
        `INSERT INTO media (id, timestamp, unit, uploader, kategori, filename, filetype, drive_url, file_id, size_bytes, keterangan, task_id, batch_id, storage_type, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'local', 'published')`,
        [id, now, unit, finalUploader, finalKategori, filename, fileType, url, relativePath, file.size, finalKeterangan, task_id || null, finalBatchId]
      );
      
      // Update task progress if task_id provided
      if (task_id) {
        await pool.execute(
          `INSERT INTO task_progress (task_id, unit, status, completed_at, completed_by, media_id, keterangan)
           VALUES (?, ?, 'Selesai', ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE status = 'Selesai', completed_at = VALUES(completed_at), completed_by = VALUES(completed_by), media_id = VALUES(media_id), keterangan = VALUES(keterangan)`,
          [task_id, unit, now, finalUploader, id, finalKeterangan]
        );
      }
      
      results.push({ id, url, filename });
    }
    
    res.json({ 
      status: 'success', 
      message: `${files.length} file berhasil diunggah!`,
      files: results
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Delete media
router.delete('/media/:id', authMiddleware(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    
    const [rows] = await pool.execute('SELECT * FROM media WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.json({ status: 'error', message: 'Data media tidak ditemukan.' });
    }
    
    const media = rows[0];
    const taskId = media.task_id;
    const unit = media.unit;
    const storedFilePath = media.drive_url;
    
    // Delete file from storage
    if (storedFilePath) {
      const relativePath = storedFilePath.replace('/uploads/', '');
      deleteFile(relativePath);
    }
    
    // Delete from database
    await pool.execute('DELETE FROM media WHERE id = ?', [id]);
    
    // Recalculate task progress if needed
    if (taskId) {
      await recalculateTaskProgress(taskId, unit);
    }
    
    res.json({ status: 'success', message: 'Data dihapus' });
  } catch (error) {
    console.error('Delete media error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

async function recalculateTaskProgress(taskId, unit) {
  const [mediaRows] = await pool.execute(
    'SELECT id, drive_url, uploader, keterangan FROM media WHERE task_id = ? AND unit = ? AND drive_url IS NOT NULL ORDER BY timestamp DESC LIMIT 1',
    [taskId, unit]
  );
  
  if (mediaRows.length > 0) {
    const latest = mediaRows[0];
    await pool.execute(
      `UPDATE task_progress SET media_id = ?, completed_by = ?, keterangan = ? WHERE task_id = ? AND unit = ?`,
      [latest.id, latest.uploader, latest.keterangan, taskId, unit]
    );
  } else {
    await pool.execute('DELETE FROM task_progress WHERE task_id = ? AND unit = ?', [taskId, unit]);
  }
}

module.exports = router;

// ============ COMMENTS API ============

// Get comments for a batch
router.get('/media/:batchId/comments', async (req, res) => {
  try {
    const { batchId } = req.params;
    const { limit = '50', offset = '0' } = req.query;
    
    const lim = Math.min(parseInt(limit, 10) || 50, 100);
    const off = parseInt(offset, 10) || 0;
    
    const [rows] = await pool.execute(
      `SELECT * FROM comments WHERE batch_id = ? AND status = 'published' ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [batchId, lim, off]
    );
    
    const [[total]] = await pool.execute(
      'SELECT COUNT(*) as total FROM comments WHERE batch_id = ? AND status = \'published\'',
      [batchId]
    );
    
    res.json({ status: 'success', data: rows, pagination: { limit: lim, offset: off, total: total.total } });
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Add comment
router.post('/media/:batchId/comments', async (req, res) => {
  try {
    const { batchId } = req.params;
    const { name, text, item_id } = req.body;
    const visitorId = req.headers['x-visitor-id'] || req.ip || 'anon';
    
    if (!name || !text) {
      return res.json({ status: 'error', message: 'Nama dan komentar wajib diisi' });
    }
    
    if (name.length > 40) {
      return res.json({ status: 'error', message: 'Nama maksimal 40 karakter' });
    }
    
    if (text.length > 2000) {
      return res.json({ status: 'error', message: 'Komentar maksimal 2000 karakter' });
    }
    
    const id = `CMT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    
    await pool.execute(
      'INSERT INTO comments (id, batch_id, item_id, visitor_id, name, text) VALUES (?, ?, ?, ?, ?, ?)',
      [id, batchId, item_id || '', visitorId, name.trim(), text.trim()]
    );
    
    // Update comment count in album_stats
    await pool.execute(
      'INSERT INTO album_stats (batch_id, comments) VALUES (?, 1) ON DUPLICATE KEY UPDATE comments = comments + 1',
      [batchId]
    );
    
    res.json({ status: 'success', message: 'Komentar berhasil ditambahkan', data: { id, batch_id: batchId, name, text, created_at: new Date().toISOString() } });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

module.exports = router;
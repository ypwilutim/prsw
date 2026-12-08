const express = require('express');
const multer = require('multer');
const router = express.Router();
const { pool } = require('../config/db');
const { authMiddleware } = require('../utils/auth');
const { generateFilePath, getMimeType, getFileType, deleteFile, UPLOAD_DIR } = require('../utils/storage');
const { getAllConfig, parseSekolah } = require('../utils/config');
const { mediaProcessor } = require('../utils/mediaProcessor');
const { r2Storage } = require('../utils/r2');
const path = require('path');
const fs = require('fs');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 * 1024 }
});

function buildMediaUrls(row, req) {
  const localUrl = row.local_path 
    ? `${req.protocol}://${req.get('host')}${row.local_path}`
    : (row.drive_url && !row.drive_url.startsWith('http') 
      ? `${req.protocol}://${req.get('host')}${row.drive_url}`
      : row.drive_url || '');
  
  const r2Url = row.r2_url || '';
  const hasR2 = row.r2_status === 'completed' && r2Url;
  
  return {
    local_url: localUrl,
    r2_url: r2Url,
    primary_url: hasR2 ? r2Url : localUrl,
    r2_status: row.r2_status || 'pending',
    r2_error: row.r2_error || null,
  };
}

router.get('/media', async (req, res) => {
  try {
    const { unit, kategori, status, limit = '50', offset = '0', cursor } = req.query;
    
    const lim = Math.min(parseInt(limit, 10) || 50, 100);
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
    
    if (cursor) {
      sql += ' AND timestamp < ?';
      params.push(cursor);
    }
    
    sql += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
    params.push(lim, off);
    
    const [rows] = await pool.execute(sql, params);
    
    const [rundownRows] = await pool.execute('SELECT id, judul, tanggal, jam FROM rundown');
    const rundownMap = {};
    rundownRows.forEach(r => {
      rundownMap[r.id] = { judul: r.judul, tanggal: r.tanggal, jam: r.jam };
    });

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
      const urls = buildMediaUrls(row, req);
      
      return {
        id: row.id,
        timestamp: row.timestamp,
        unit: row.unit,
        uploader: row.uploader,
        kategori: row.kategori,
        filename: row.filename,
        filetype: row.filetype,
        drive_url: urls.primary_url,
        local_url: urls.local_url,
        r2_url: urls.r2_url,
        r2_status: urls.r2_status,
        r2_error: urls.r2_error,
        file_id: row.file_id,
        keterangan: row.keterangan,
        task_id: row.task_id,
        batch_id: row.batch_id,
        task_judul: task.judul || '',
        task_schedule: task.tanggal && task.jam ? `${task.tanggal} ${task.jam}` : '',
        likes: stats.likes,
        comments: stats.comments,
        shares: stats.views,
        original_size_bytes: row.original_size_bytes || row.size_bytes || 0,
        compressed_size_bytes: row.compressed_size_bytes || 0,
      };
    });
    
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

router.post('/media/:batchId/like', async (req, res) => {
  try {
    const { batchId } = req.params;
    const visitorId = req.headers['x-visitor-id'] || req.ip || 'anon';

    const [existing] = await pool.execute(
      'SELECT 1 FROM likes WHERE batch_id = ? AND visitor_id = ?',
      [batchId, visitorId]
    );

    if (existing.length > 0) {
      await pool.execute('DELETE FROM likes WHERE batch_id = ? AND visitor_id = ?', [batchId, visitorId]);
      await pool.execute(
        'UPDATE album_stats SET likes = GREATEST(likes - 1, 0) WHERE batch_id = ?',
        [batchId]
      );
      return res.json({ status: 'success', liked: false });
    }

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
    
    for (const file of files) {
      if (file.size > maxBytes) {
        return res.json({ 
          status: 'error', 
          message: `File "${file.originalname}" melebihi batas ${maxMb}MB.` 
        });
      }
    }
    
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
      
      fs.writeFileSync(fullPath, file.buffer);
      
      const id = `MED-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      
      await pool.execute(
        `INSERT INTO media 
          (id, timestamp, unit, uploader, kategori, filename, filetype, 
           drive_url, file_id, size_bytes, local_path, original_size_bytes,
           r2_key, r2_url, r2_status, r2_error, compressed_size_bytes,
           compression_attempts, keterangan, task_id, batch_id, storage_type, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'local', 'published')`,
        [
          id, now, unit, finalUploader, finalKategori, filename, fileType,
          url, relativePath, file.size, url, file.size,
          null, null, 'pending', null, 0,
          0, finalKeterangan, task_id || null, finalBatchId
        ]
      );
      
      if (task_id) {
        await pool.execute(
          `INSERT INTO task_progress (task_id, unit, status, completed_at, completed_by, media_id, keterangan)
           VALUES (?, ?, 'Selesai', ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE status = 'Selesai', completed_at = VALUES(completed_at), completed_by = VALUES(completed_by), media_id = VALUES(media_id), keterangan = VALUES(keterangan)`,
          [task_id, unit, now, finalUploader, id, finalKeterangan]
        );
      }
      
      mediaProcessor.addToQueue(id);
      
      results.push({ 
        id, 
        url, 
        local_url: url,
        r2_url: null,
        r2_status: 'pending',
        filename 
      });
    }
    
    res.json({ 
      status: 'success', 
      message: `${files.length} file berhasil diunggah! Proses kompresi & upload ke R2 berjalan di latar belakang.`,
      files: results
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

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
    
    if (media.local_path) {
      const relativePath = media.local_path.replace('/uploads/', '');
      deleteFile(relativePath);
    }
    
    if (media.r2_key && r2Storage.isReady()) {
      try {
        await r2Storage.deleteFile(media.r2_key);
        console.log(`[Media] Deleted R2 object: ${media.r2_key}`);
      } catch (r2Error) {
        console.warn(`[Media] Failed to delete R2 object ${media.r2_key}:`, r2Error.message);
      }
    }
    
    await pool.execute('DELETE FROM media WHERE id = ?', [id]);
    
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
    'SELECT id, local_path, r2_url, uploader, keterangan FROM media WHERE task_id = ? AND unit = ? AND (local_path IS NOT NULL OR r2_url IS NOT NULL) ORDER BY timestamp DESC LIMIT 1',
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
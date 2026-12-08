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

// Get media (with filters)
router.get('/media', async (req, res) => {
  try {
    const { unit, kategori, status } = req.query;
    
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
    
    sql += ' ORDER BY timestamp DESC';
    
    const [rows] = await pool.execute(sql, params);
    
    // Get rundown map for task info
    const [rundownRows] = await pool.execute('SELECT id, judul, tanggal, jam FROM rundown');
    const rundownMap = {};
    rundownRows.forEach(r => {
      rundownMap[r.id] = { judul: r.judul, tanggal: r.tanggal, jam: r.jam };
    });
    
    const data = rows.map(row => {
      const task = rundownMap[row.task_id] || {};
      const filePath = row.file_path || '';
      const isR2 = row.storage_type === 'r2';
      const driveUrl = isR2 && row.drive_url 
        ? row.drive_url 
        : (filePath ? `${req.protocol}://${req.get('host')}${filePath}` : '');
      return {
        id: row.id,
        timestamp: row.timestamp,
        unit: row.unit,
        uploader: row.uploader,
        kategori: row.kategori,
        filename: row.filename,
        filetype: row.filetype,
        drive_url: driveUrl,
        file_id: filePath,
        keterangan: row.keterangan,
        task_id: row.task_id,
        storage_type: row.storage_type,
        batch_id: row.batch_id,
        task_judul: task.judul || '',
        task_schedule: task.tanggal && task.jam ? `${task.tanggal} ${task.jam}` : ''
      };
    });
    
    res.json({ status: 'success', data });
  } catch (error) {
    console.error('Get media error:', error);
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
        `INSERT INTO media (id, timestamp, unit, uploader, kategori, filename, filetype, file_path, file_size, mime_type, storage_type, keterangan, task_id, batch_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, now, unit, finalUploader, finalKategori, filename, fileType, url, file.size, mimeType, 'local', finalKeterangan, task_id || null, finalBatchId]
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
    const { file_id } = req.query;
    
    const [rows] = await pool.execute('SELECT * FROM media WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.json({ status: 'error', message: 'Data media tidak ditemukan.' });
    }
    
    const media = rows[0];
    const taskId = media.task_id;
    const unit = media.unit;
    const storageType = media.storage_type;
    const storedFileId = media.file_path;
    
    // Delete file from storage
    if (storageType !== 'r2' && file_id && file_id === storedFileId) {
      // Extract relative path from URL
      const relativePath = storedFileId.replace('/uploads/', '');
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
    'SELECT id, file_path, uploader, keterangan FROM media WHERE task_id = ? AND unit = ? AND file_path IS NOT NULL ORDER BY timestamp DESC LIMIT 1',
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
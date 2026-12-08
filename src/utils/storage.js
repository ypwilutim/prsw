const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';

function ensureUploadDirs() {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

function sanitizeFilename(name) {
  return String(name || 'file')
    .replace(/[\\/:*?"<>|\r\n]+/g, '_')
    .slice(0, 120)
    .trim() || 'file';
}

function getUnitSlug(unit) {
  return String(unit || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
}

function generateFilePath(unit, filename) {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  
  const unitSlug = getUnitSlug(unit);
  const timestamp = Date.now();
  const random = crypto.randomBytes(4).toString('hex');
  const safeFilename = sanitizeFilename(filename);
  
  const relativePath = path.join(unitSlug, String(year), month, day, `${timestamp}-${random}-${safeFilename}`);
  const fullPath = path.join(UPLOAD_DIR, relativePath);
  
  const dir = path.dirname(fullPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  return { fullPath, relativePath, url: `/uploads/${relativePath.replace(/\\/g, '/')}` };
}

function getFileStats(filePath) {
  try {
    const stats = fs.statSync(filePath);
    return { size: stats.size, exists: true };
  } catch {
    return { size: 0, exists: false };
  }
}

function deleteFile(relativePath) {
  try {
    const fullPath = path.join(UPLOAD_DIR, relativePath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function getMimeType(filename) {
  const ext = path.extname(filename).toLowerCase();
  const mimeTypes = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.mp4': 'video/mp4',
    '.m4v': 'video/mp4',
    '.mov': 'video/quicktime',
    '.webm': 'video/webm',
    '.ogv': 'video/ogg',
    '.3gp': 'video/3gpp'
  };
  return mimeTypes[ext] || 'application/octet-stream';
}

function getFileType(mimeType) {
  return mimeType.startsWith('video/') ? 'video' : 'image';
}

module.exports = {
  ensureUploadDirs,
  sanitizeFilename,
  getUnitSlug,
  generateFilePath,
  getFileStats,
  deleteFile,
  getMimeType,
  getFileType,
  UPLOAD_DIR
};
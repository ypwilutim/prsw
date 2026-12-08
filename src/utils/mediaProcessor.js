const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const { promisify } = require('util');
const { execFile } = require('child_process');
const { pool } = require('../config/db');
const { r2Storage } = require('./r2');
const { UPLOAD_DIR } = require('./storage');

const execFileAsync = promisify(execFile);

class MediaProcessor {
  constructor() {
    this.queue = [];
    this.processing = false;
    this.maxRetries = 3;
    this.retryDelayMs = 5000;
    this.ffmpegAvailable = null;
    this.maxR2SizeBytes = 2048 * 1024 * 1024; // 2GB default
  }

  async checkFFmpeg() {
    if (this.ffmpegAvailable !== null) return this.ffmpegAvailable;
    try {
      await execFileAsync('ffmpeg', ['-version'], { timeout: 5000 });
      this.ffmpegAvailable = true;
      console.log('[MediaProcessor] ffmpeg is available');
    } catch (error) {
      this.ffmpegAvailable = false;
      console.warn('[MediaProcessor] ffmpeg not available, video compression will be skipped');
    }
    return this.ffmpegAvailable;
  }

  async getMaxR2Size() {
    try {
      const [rows] = await pool.execute(
        "SELECT config_value FROM config WHERE config_key = 'MAX_R2_MB'"
      );
      if (rows.length > 0 && rows[0].config_value) {
        return parseInt(rows[0].config_value, 10) * 1024 * 1024;
      }
    } catch (error) {
      console.warn('[MediaProcessor] Could not read MAX_R2_MB from config, using default');
    }
    return this.maxR2SizeBytes;
  }

  async compressImage(inputPath, outputPath, options = {}) {
    const {
      quality = 80,
      maxWidth = 1920,
      maxHeight = 1080,
      format = 'webp',
    } = options;

    const pipeline = sharp(inputPath)
      .rotate() // Auto-rotate based on EXIF
      .resize(maxWidth, maxHeight, {
        fit: 'inside',
        withoutEnlargement: true,
      });

    if (format === 'webp') {
      pipeline.webp({ quality, effort: 4 });
    } else if (format === 'jpeg') {
      pipeline.jpeg({ quality, progressive: true });
    } else if (format === 'png') {
      pipeline.png({ compressionLevel: 8 });
    }

    await pipeline.toFile(outputPath);
    const stats = fs.statSync(outputPath);
    return stats.size;
  }

  async compressVideo(inputPath, outputPath, options = {}) {
    const ffmpegAvailable = await this.checkFFmpeg();
    if (!ffmpegAvailable) {
      throw new Error('ffmpeg not available for video compression');
    }

    const {
      crf = 28,
      preset = 'medium',
      maxWidth = 1280,
      maxHeight = 720,
      audioBitrate = '96k',
    } = options;

    const scaleFilter = `scale='min(${maxWidth},iw)':'min(${maxHeight},ih)':force_original_aspect_ratio=decrease`;

    const args = [
      '-y',
      '-i', inputPath,
      '-vf', scaleFilter,
      '-c:v', 'libx264',
      '-preset', preset,
      '-crf', String(crf),
      '-c:a', 'aac',
      '-b:a', audioBitrate,
      '-movflags', '+faststart',
      '-f', 'mp4',
      outputPath,
    ];

    await execFileAsync('ffmpeg', args, { timeout: 300000 }); // 5 min timeout
    const stats = fs.statSync(outputPath);
    return stats.size;
  }

  async processMedia(mediaId) {
    const [rows] = await pool.execute(
      `SELECT id, local_path, filename, filetype, r2_key, r2_status, compression_attempts, original_size_bytes
       FROM media WHERE id = ?`,
      [mediaId]
    );

    if (rows.length === 0) {
      throw new Error(`Media ${mediaId} not found`);
    }

    const media = rows[0];

    if (!media.local_path || !fs.existsSync(path.join(UPLOAD_DIR, media.local_path.replace('/uploads/', '')))) {
      throw new Error(`Original file not found at local_path: ${media.local_path}`);
    }

    if (media.r2_status === 'completed') {
      console.log(`[MediaProcessor] Media ${mediaId} already has R2 upload, skipping`);
      return { success: true, skipped: true };
    }

    if (media.compression_attempts >= this.maxRetries) {
      throw new Error(`Max retries (${this.maxRetries}) exceeded for media ${mediaId}`);
    }

    const localFilePath = path.join(UPLOAD_DIR, media.local_path.replace('/uploads/', ''));
    const tempDir = path.join(UPLOAD_DIR, 'temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const ext = media.filetype === 'video' ? '.mp4' : '.webp';
    const compressedPath = path.join(tempDir, `compressed-${media.id}${ext}`);

    try {
      await pool.execute(
        'UPDATE media SET r2_status = ?, compression_attempts = compression_attempts + 1, last_compression_at = NOW() WHERE id = ?',
        ['uploading', mediaId]
      );

      let compressedSize = 0;
      const maxR2Size = await this.getMaxR2Size();

      if (media.filetype === 'video') {
        try {
          compressedSize = await this.compressVideo(localFilePath, compressedPath);
        } catch (videoError) {
          console.warn(`[MediaProcessor] Video compression failed for ${mediaId}: ${videoError.message}`);
          throw new Error(`Video compression failed: ${videoError.message}`);
        }
      } else {
        compressedSize = await this.compressImage(localFilePath, compressedPath);
      }

      if (compressedSize > maxR2Size) {
        throw new Error(`Compressed file size (${compressedSize} bytes) exceeds MAX_R2_MB limit`);
      }

      const compressedBuffer = fs.readFileSync(compressedPath);
      const mimeType = media.filetype === 'video' ? 'video/mp4' : 'image/webp';
      
      const r2Key = media.r2_key || r2Storage.generateKey(
        media.id.split('-')[1] || 'unknown',
        media.filename,
        media.filetype
      );
      
      const r2Url = await r2Storage.uploadFile(r2Key, compressedBuffer, mimeType);

      await pool.execute(
        `UPDATE media SET 
          r2_key = ?, 
          r2_url = ?, 
          r2_status = ?, 
          r2_error = NULL,
          compressed_size_bytes = ?,
          last_compression_at = NOW()
        WHERE id = ?`,
        [r2Key, r2Url, 'completed', compressedSize, mediaId]
      );

      console.log(`[MediaProcessor] Successfully uploaded ${mediaId} to R2: ${r2Url} (${compressedSize} bytes)`);

      if (fs.existsSync(compressedPath)) {
        fs.unlinkSync(compressedPath);
      }

      return { success: true, r2Url, compressedSize };
    } catch (error) {
      const errorMessage = error.message;
      console.error(`[MediaProcessor] Failed to process ${mediaId}: ${errorMessage}`);

      await pool.execute(
        `UPDATE media SET 
          r2_status = ?, 
          r2_error = ?,
          last_compression_at = NOW()
        WHERE id = ?`,
        ['failed', errorMessage, mediaId]
      );

      if (fs.existsSync(compressedPath)) {
        fs.unlinkSync(compressedPath);
      }

      throw error;
    }
  }

  addToQueue(mediaId) {
    if (!this.queue.includes(mediaId)) {
      this.queue.push(mediaId);
      console.log(`[MediaProcessor] Added ${mediaId} to queue. Queue length: ${this.queue.length}`);
    }
    this.processQueue();
  }

  async processQueue() {
    if (this.processing || this.queue.length === 0) return;

    this.processing = true;

    while (this.queue.length > 0) {
      const mediaId = this.queue.shift();
      let attempts = 0;

      while (attempts < this.maxRetries) {
        try {
          await this.processMedia(mediaId);
          break;
        } catch (error) {
          attempts++;
          console.error(`[MediaProcessor] Attempt ${attempts} failed for ${mediaId}: ${error.message}`);
          
          if (attempts < this.maxRetries) {
            console.log(`[MediaProcessor] Retrying ${mediaId} in ${this.retryDelayMs}ms...`);
            await new Promise(resolve => setTimeout(resolve, this.retryDelayMs * attempts));
          }
        }
      }
    }

    this.processing = false;
  }
}

const mediaProcessor = new MediaProcessor();

module.exports = { mediaProcessor, MediaProcessor };
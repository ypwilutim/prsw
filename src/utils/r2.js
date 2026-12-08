const { S3Client, PutObjectCommand, DeleteObjectCommand, HeadObjectCommand } = require('@aws-sdk/client-s3');
require('dotenv').config();

class R2Storage {
  constructor() {
    this.bucketName = process.env.R2_BUCKET_NAME || 'persawi';
    this.accountId = process.env.R2_ACCOUNT_ID || '9fb043e8e90c350cdc7fc24e45b3c524';
    this.endpoint = process.env.R2_ENDPOINT || `https://${this.accountId}.r2.cloudflarestorage.com`;
    this.publicBaseUrl = process.env.R2_PUBLIC_BASE_URL || 'https://pub-6f9614c3dba24c9e99943d678a420428.r2.dev';
    this.accessKeyId = process.env.R2_ACCESS_KEY_ID;
    this.secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

    this.client = null;
    this.initialized = false;
    this.initError = null;
  }

  initialize() {
    if (this.initialized) return this.client !== null;
    
    if (!this.accessKeyId || !this.secretAccessKey) {
      this.initError = 'R2 credentials not configured (R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY)';
      console.warn('[R2] ' + this.initError);
      this.initialized = true;
      return false;
    }

    try {
      this.client = new S3Client({
        region: 'auto',
        endpoint: this.endpoint,
        credentials: {
          accessKeyId: this.accessKeyId,
          secretAccessKey: this.secretAccessKey,
        },
      });
      this.initialized = true;
      console.log('[R2] Client initialized successfully');
      return true;
    } catch (error) {
      this.initError = error.message;
      console.error('[R2] Failed to initialize client:', error.message);
      this.initialized = true;
      return false;
    }
  }

  isReady() {
    return this.initialized && this.client !== null;
  }

  getInitError() {
    return this.initError;
  }

  getPublicUrl(key) {
    return `${this.publicBaseUrl}/${key}`;
  }

  async uploadFile(key, fileBuffer, contentType, options = {}) {
    if (!this.isReady()) {
      throw new Error(this.initError || 'R2 client not initialized');
    }

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: key,
      Body: fileBuffer,
      ContentType: contentType,
      CacheControl: options.cacheControl || 'public, max-age=31536000, immutable',
      Metadata: options.metadata || {},
    });

    await this.client.send(command);
    return this.getPublicUrl(key);
  }

  async deleteFile(key) {
    if (!this.isReady()) {
      throw new Error(this.initError || 'R2 client not initialized');
    }

    const command = new DeleteObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    });

    await this.client.send(command);
    return true;
  }

  async fileExists(key) {
    if (!this.isReady()) {
      return false;
    }

    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });
      await this.client.send(command);
      return true;
    } catch (error) {
      if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
        return false;
      }
      throw error;
    }
  }

  generateKey(unit, filename, fileType) {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    
    const unitSlug = String(unit || 'unknown')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60);
    
    const timestamp = Date.now();
    const random = require('crypto').randomBytes(4).toString('hex');
    const safeFilename = String(filename || 'file')
      .replace(/[\\/:*?"<>|\r\n]+/g, '_')
      .slice(0, 120)
      .trim() || 'file';
    
    const ext = fileType === 'video' ? '.mp4' : '.webp';
    const baseName = safeFilename.replace(/\.[^/.]+$/, '');
    
    return `${unitSlug}/${year}/${month}/${day}/${timestamp}-${random}-${baseName}${ext}`;
  }
}

const r2Storage = new R2Storage();

module.exports = { r2Storage, R2Storage };
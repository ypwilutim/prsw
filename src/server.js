const express = require('express');
const cors = require('cors');
const compression = require('compression');
const path = require('path');
require('dotenv').config();

const { testConnection } = require('./config/db');
const { ensureUploadDirs } = require('./utils/storage');
const authRoutes = require('./routes/auth');
const mediaRoutes = require('./routes/media');
const rundownRoutes = require('./routes/rundown');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(compression()); // Enable gzip/brotli compression
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve static files with caching
// Uploads: long-term cache (immutable content)
app.use('/uploads', express.static(path.join(__dirname, '../uploads'), {
  maxAge: '1y',
  etag: true,
  lastModified: true,
  setHeaders: (res, filePath) => {
    // Videos: shorter cache, allow range requests
    if (filePath.endsWith('.mp4') || filePath.endsWith('.webm') || filePath.endsWith('.mov')) {
      res.setHeader('Cache-Control', 'public, max-age=86400'); // 1 day for videos
      res.setHeader('Accept-Ranges', 'bytes');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); // 1 year for images
    }
  }
}));

// Serve static assets (CSS, JS, images) with caching - EXCLUDE HTML files
app.use(express.static(path.join(__dirname, '../'), {
  maxAge: '1h',
  etag: true,
  // Don't serve HTML files through static middleware (we handle them below with no-cache)
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
  }
}));

// Serve frontend HTML files with NO caching
const frontendFiles = ['public.html', 'login.html', 'register.html', 'media.html', 'admin.html', 'index.html'];
frontendFiles.forEach(file => {
  app.get(`/${file}`, (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.sendFile(path.join(__dirname, `../${file}`));
  });
});

// Root redirect
app.get('/', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.sendFile(path.join(__dirname, '../index.html'));
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api', authRoutes);
app.use('/api', mediaRoutes);
app.use('/api', rundownRoutes);
app.use('/api', adminRoutes);

// 404 handler for API
app.use('/api/*', (req, res) => {
  res.status(404).json({ status: 'error', message: 'Endpoint tidak ditemukan' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ status: 'error', message: 'Internal server error' });
});

// Start server
async function start() {
  // Ensure upload directories exist
  ensureUploadDirs();
  
  // Test database connection
  const connected = await testConnection();
  if (!connected) {
    console.error('Failed to connect to database. Exiting...');
    process.exit(1);
  }
  
  app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║  PERSAWI 2026 Media Center - Standalone Server               ║
║  Running on http://localhost:${PORT}                            ║
║  Database: MariaDB                                            ║
║  Storage: Local filesystem (./uploads)                       ║
╚══════════════════════════════════════════════════════════════╝
    `);
  });
}

start().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
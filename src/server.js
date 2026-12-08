const express = require('express');
const cors = require('cors');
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
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve static files (uploads and frontend)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use(express.static(path.join(__dirname, '../')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api', authRoutes);
app.use('/api', mediaRoutes);
app.use('/api', rundownRoutes);
app.use('/api', adminRoutes);

// Serve frontend HTML files for SPA-like behavior
const frontendFiles = ['public.html', 'login.html', 'register.html', 'media.html', 'admin.html', 'index.html'];
frontendFiles.forEach(file => {
  app.get(`/${file}`, (req, res) => {
    res.sendFile(path.join(__dirname, `../${file}`));
  });
});

// Root redirect
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../index.html'));
});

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
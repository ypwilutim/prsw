const { pool } = require('../config/db');
require('dotenv').config();

const SCHEMA = `
-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'media') NOT NULL DEFAULT 'media',
  unit VARCHAR(200) NOT NULL,
  nama VARCHAR(200) NOT NULL,
  telepon VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_username (username),
  INDEX idx_unit_role (unit, role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Config table (key-value store)
CREATE TABLE IF NOT EXISTS config (
  config_key VARCHAR(100) PRIMARY KEY,
  config_value TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Media table
CREATE TABLE IF NOT EXISTS media (
  id VARCHAR(50) PRIMARY KEY,
  timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  unit VARCHAR(200) NOT NULL,
  uploader VARCHAR(200) NOT NULL,
  kategori VARCHAR(100) NOT NULL DEFAULT 'Candid_Lainnya',
  filename VARCHAR(255) NOT NULL,
  filetype ENUM('image', 'video') NOT NULL DEFAULT 'image',
  file_path VARCHAR(500) NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  mime_type VARCHAR(100) NOT NULL,
  storage_type ENUM('local') NOT NULL DEFAULT 'local',
  keterangan TEXT,
  task_id VARCHAR(50),
  batch_id VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_unit (unit),
  INDEX idx_kategori (kategori),
  INDEX idx_task_id (task_id),
  INDEX idx_batch_id (batch_id),
  INDEX idx_timestamp (timestamp),
  INDEX idx_unit_timestamp (unit, timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Rundown table
CREATE TABLE IF NOT EXISTS rundown (
  id VARCHAR(50) PRIMARY KEY,
  tanggal DATE NOT NULL,
  jam TIME NOT NULL,
  judul VARCHAR(300) NOT NULL,
  kategori VARCHAR(100) NOT NULL DEFAULT 'Candid_Lainnya',
  lokasi VARCHAR(300),
  keterangan TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tanggal_jam (tanggal, jam),
  INDEX idx_kategori (kategori)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Task Progress table
CREATE TABLE IF NOT EXISTS task_progress (
  id INT AUTO_INCREMENT PRIMARY KEY,
  task_id VARCHAR(50) NOT NULL,
  unit VARCHAR(200) NOT NULL,
  status ENUM('Belum', 'Selesai') NOT NULL DEFAULT 'Belum',
  completed_at DATETIME,
  completed_by VARCHAR(200),
  media_id VARCHAR(50),
  keterangan TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_task_unit (task_id, unit),
  INDEX idx_task_id (task_id),
  INDEX idx_unit (unit),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default config
INSERT IGNORE INTO config (config_key, config_value) VALUES
('FOLDER_ID', ''),
('EVENT_NAME', 'PERSAWI 2026'),
('EVENT_SUBTITLE', 'Perkemahan Santri Wahdah Islamiyah'),
('EVENT_SLOGAN', 'Tunas Muda Berjiwa Rabbani Menuju Luwu Timur Juara'),
('SEKOLAH', 'SDIT Insan Rabbani Malili'),
('USER_COUNTER', '0'),
('MAX_FILE_MB', '25'),
('MAX_R2_MB', '2048');

-- Insert default admin user (password: admin2026)
INSERT IGNORE INTO users (username, password_hash, role, unit, nama, telepon) VALUES
('admin', '$2a$10$ucO0Aht7ZJSBwzi1Rc5FxuEV3/5Tzf7.w3nlYwrKLHGP85SnleBkm', 'admin', 'Koordinator YPWI', 'Akbar Irwansya', '');

-- Insert default media user (password: media2026)
INSERT IGNORE INTO users (username, password_hash, role, unit, nama, telepon) VALUES
('malili1', '$2a$10$xreOjxXU3BFV2awX39V1IukeidLwHZXqNASoFKsPzLYRjWCIwM/ZC', 'media', 'SDIT Insan Rabbani Malili', 'Tim Media 1', '');
`;

async function initDatabase() {
  console.log('Initializing database...');
  
  const statements = SCHEMA.split(';').filter(s => s.trim());
  
  for (const statement of statements) {
    if (statement.trim()) {
      try {
        await pool.execute(statement);
        console.log('✓ Executed:', statement.trim().split('\n')[0].substring(0, 60) + '...');
      } catch (error) {
        if (!error.message.includes('Duplicate entry') && !error.message.includes('already exists')) {
          console.error('✗ Error:', error.message);
          console.error('Statement:', statement.trim().substring(0, 200));
        }
      }
    }
  }
  
  console.log('Database initialization complete');
  await pool.end();
  process.exit(0);
}

initDatabase().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
const { pool } = require('../config/db');
require('dotenv').config();

const SCHEMA = `
-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(64) NOT NULL,
  password VARCHAR(255) DEFAULT '' COMMENT 'Legacy plaintext, dikosongkan setelah PBKDF2 hash',
  role ENUM('admin','media','pendamping','juri') NOT NULL DEFAULT 'media',
  unit VARCHAR(128) DEFAULT '',
  nama VARCHAR(128) DEFAULT '',
  telepon VARCHAR(32) DEFAULT '',
  email VARCHAR(128) DEFAULT '',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  password_salt VARCHAR(64) DEFAULT '',
  password_hash VARCHAR(128) DEFAULT '',
  password_algo VARCHAR(32) DEFAULT '',
  must_change_password TINYINT(1) NOT NULL DEFAULT 0,
  failed_attempts INT UNSIGNED NOT NULL DEFAULT 0,
  locked_until DATETIME DEFAULT NULL,
  last_login_at DATETIME DEFAULT NULL,
  token_version INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY idx_username (username),
  KEY idx_role (role),
  KEY idx_unit (unit)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Config table
CREATE TABLE IF NOT EXISTS config (
  config_key VARCHAR(64) NOT NULL,
  config_value TEXT DEFAULT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (config_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Media table
CREATE TABLE IF NOT EXISTS media (
  id VARCHAR(64) NOT NULL,
  timestamp DATETIME DEFAULT NULL,
  unit VARCHAR(128) DEFAULT '',
  uploader VARCHAR(128) DEFAULT '',
  kategori VARCHAR(128) DEFAULT '',
  filename VARCHAR(255) DEFAULT '',
  filetype ENUM('image','video') NOT NULL DEFAULT 'image',
  drive_url TEXT DEFAULT NULL,
  file_id VARCHAR(255) DEFAULT '' COMMENT 'Tidak dipakai lagi (R2-only), tetap ada untuk migrasi',
  keterangan TEXT DEFAULT NULL,
  task_id VARCHAR(64) DEFAULT NULL,
  storage_type VARCHAR(20) NOT NULL DEFAULT 'r2',
  batch_id VARCHAR(64) DEFAULT '',
  size_bytes BIGINT UNSIGNED NOT NULL DEFAULT 0,
  status ENUM('published','pending','rejected','draft') NOT NULL DEFAULT 'published',
  review_note TEXT DEFAULT NULL,
  reviewed_by VARCHAR(64) DEFAULT '',
  reviewed_at DATETIME DEFAULT NULL,
  deleted_at DATETIME DEFAULT NULL,
  deleted_by VARCHAR(64) DEFAULT '',
  updated_at DATETIME DEFAULT NULL,
  poster_url TEXT DEFAULT NULL,
  checksum VARCHAR(255) DEFAULT '',
  PRIMARY KEY (id),
  KEY idx_unit (unit),
  KEY idx_task (task_id),
  KEY idx_batch (batch_id),
  KEY idx_status (status),
  KEY idx_deleted (deleted_at),
  KEY idx_timestamp (timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Album stats table
CREATE TABLE IF NOT EXISTS album_stats (
  batch_id VARCHAR(64) NOT NULL,
  likes INT UNSIGNED NOT NULL DEFAULT 0,
  comments INT UNSIGNED NOT NULL DEFAULT 0,
  views INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (batch_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Comments table
CREATE TABLE IF NOT EXISTS comments (
  id VARCHAR(64) NOT NULL,
  batch_id VARCHAR(64) NOT NULL,
  item_id VARCHAR(64) DEFAULT '',
  visitor_id VARCHAR(64) NOT NULL,
  name VARCHAR(40) NOT NULL,
  text TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  status ENUM('published','rejected') NOT NULL DEFAULT 'published',
  PRIMARY KEY (id),
  KEY idx_batch (batch_id),
  KEY idx_visitor (visitor_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Likes table
CREATE TABLE IF NOT EXISTS likes (
  batch_id VARCHAR(64) NOT NULL,
  visitor_id VARCHAR(64) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (batch_id, visitor_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Views table
CREATE TABLE IF NOT EXISTS views (
  batch_id VARCHAR(64) NOT NULL,
  visitor_id VARCHAR(64) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (batch_id, visitor_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Rundown table
CREATE TABLE IF NOT EXISTS rundown (
  id VARCHAR(64) NOT NULL,
  tanggal DATE NOT NULL,
  jam TIME NOT NULL,
  judul VARCHAR(255) NOT NULL,
  kategori VARCHAR(128) DEFAULT '',
  lokasi VARCHAR(255) DEFAULT '',
  keterangan TEXT DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT NULL,
  assigned_units TEXT DEFAULT NULL COMMENT 'Comma-separated unit names; kosong = semua unit',
  PRIMARY KEY (id),
  KEY idx_tanggal (tanggal),
  KEY idx_kategori (kategori)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Task progress table
CREATE TABLE IF NOT EXISTS task_progress (
  task_id VARCHAR(64) NOT NULL,
  unit VARCHAR(128) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'Belum',
  completed_at DATETIME DEFAULT NULL,
  completed_by VARCHAR(64) DEFAULT '',
  media_id VARCHAR(64) DEFAULT '',
  keterangan TEXT DEFAULT NULL,
  PRIMARY KEY (task_id, unit),
  KEY idx_unit (unit)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Competitions table
CREATE TABLE IF NOT EXISTS competitions (
  id VARCHAR(64) NOT NULL,
  nama VARCHAR(128) NOT NULL,
  kategori VARCHAR(64) NOT NULL DEFAULT 'Kegiatan_Lomba',
  criteria TEXT DEFAULT NULL COMMENT 'JSON array: [{name, max_score}]',
  description TEXT DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_kategori (kategori),
  KEY idx_is_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Competition schedule table
CREATE TABLE IF NOT EXISTS competition_schedule (
  id VARCHAR(64) NOT NULL,
  competition_id VARCHAR(64) NOT NULL,
  tanggal DATE NOT NULL,
  jam TIME NOT NULL,
  lokasi VARCHAR(200) NOT NULL DEFAULT '',
  keterangan TEXT DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_competition (competition_id),
  KEY idx_tanggal (tanggal)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Registrations table
CREATE TABLE IF NOT EXISTS registrations (
  id VARCHAR(64) NOT NULL,
  sekolah VARCHAR(200) NOT NULL,
  pendamping_nama VARCHAR(128) NOT NULL,
  pendamping_telepon VARCHAR(32) NOT NULL,
  user_id INT UNSIGNED DEFAULT NULL COMMENT 'FK ke users.id (role pendamping)',
  status ENUM('draft','submitted','verified','rejected') NOT NULL DEFAULT 'draft',
  notes TEXT DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY idx_sekolah (sekolah),
  KEY idx_user_id (user_id),
  KEY idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Participants table
CREATE TABLE IF NOT EXISTS participants (
  id VARCHAR(64) NOT NULL,
  registration_id VARCHAR(64) NOT NULL,
  nama VARCHAR(128) NOT NULL,
  kelas VARCHAR(32) NOT NULL,
  ukuran_baju VARCHAR(16) NOT NULL DEFAULT '',
  foto_url VARCHAR(500) DEFAULT NULL,
  surat_izin_url VARCHAR(500) DEFAULT NULL,
  kartu_keluarga_url VARCHAR(500) DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_registration (registration_id),
  KEY idx_nama (nama)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Participant Lomba table
CREATE TABLE IF NOT EXISTS participant_lomba (
  participant_id VARCHAR(64) NOT NULL,
  competition_id VARCHAR(64) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (participant_id, competition_id),
  KEY idx_competition (competition_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Teams table
CREATE TABLE IF NOT EXISTS teams (
  id VARCHAR(64) NOT NULL,
  registration_id VARCHAR(64) NOT NULL,
  competition_id VARCHAR(64) NOT NULL,
  nama VARCHAR(128) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_registration (registration_id),
  KEY idx_competition (competition_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Team members table
CREATE TABLE IF NOT EXISTS team_members (
  team_id VARCHAR(64) NOT NULL,
  participant_id VARCHAR(64) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (team_id, participant_id),
  KEY idx_participant (participant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Scores table
CREATE TABLE IF NOT EXISTS scores (
  id VARCHAR(64) NOT NULL,
  competition_id VARCHAR(64) NOT NULL,
  scope ENUM('siswa','team','kontingen') NOT NULL DEFAULT 'siswa',
  participant_id VARCHAR(64) DEFAULT NULL,
  team_id VARCHAR(64) DEFAULT NULL,
  registration_id VARCHAR(64) DEFAULT NULL,
  juri_id INT UNSIGNED DEFAULT NULL COMMENT 'FK ke users.id (role juri)',
  criteria_scores TEXT DEFAULT NULL COMMENT 'JSON: {"Kriteria A": 85, "Kriteria B": 90}',
  total DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  notes TEXT DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_competition (competition_id),
  KEY idx_scope (scope),
  KEY idx_participant (participant_id),
  KEY idx_team (team_id),
  KEY idx_registration (registration_id),
  KEY idx_juri (juri_id),
  KEY idx_published (is_published)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Juri assignments table
CREATE TABLE IF NOT EXISTS juri_assignments (
  juri_id INT UNSIGNED NOT NULL,
  competition_id VARCHAR(64) NOT NULL,
  assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (juri_id, competition_id),
  KEY idx_competition (competition_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sessions table
CREATE TABLE IF NOT EXISTS sessions (
  session_id VARCHAR(64) NOT NULL,
  user_id INT UNSIGNED DEFAULT NULL,
  data TEXT DEFAULT NULL,
  expires_at DATETIME DEFAULT NULL,
  PRIMARY KEY (session_id),
  KEY idx_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Reminder log table
CREATE TABLE IF NOT EXISTS reminder_log (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  task_id VARCHAR(64) NOT NULL,
  unit VARCHAR(128) NOT NULL,
  email VARCHAR(128) DEFAULT '',
  sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(16) DEFAULT 'sent',
  PRIMARY KEY (id),
  UNIQUE KEY idx_task_unit (task_id, unit)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Migrations table
CREATE TABLE IF NOT EXISTS migrations (
  filename VARCHAR(255) NOT NULL,
  applied_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (filename)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Insert default config
INSERT IGNORE INTO config (config_key, config_value) VALUES
('AUTH_ITERATIONS','5000'),
('AUTH_LOCK_MINUTES','15'),
('AUTH_MAX_ATTEMPTS','5'),
('DEFAULT_MEDIA_STATUS','published'),
('ENABLE_MODERATION','false'),
('ENABLE_PWA','true'),
('EVENT_NAME','PERSAWI 2026'),
('EVENT_SLOGAN','Tunas Muda Berjiwa Rabbani Menuju Luwu Timur Juara'),
('EVENT_SUBTITLE','Perkemahan Santri Wahdah Islamiyah'),
('FOLDER_ID','TEMPEL_FOLDER_ID_DISINI'),
('FORCE_R2_ALL','true'),
('GALLERY_PAGE_SIZE','24'),
('MAX_FILE_MB','25'),
('MAX_FILE_MB_PENDAFTARAN','5'),
('MAX_R2_MB','2048'),
('MAX_SISWA_PER_KONTINGEN','50'),
('PENDAFTARAN_DEADLINE','2026-12-10'),
('PENDAFTARAN_ENABLED','true'),
('PENDDAFTARAN_USER_COUNTER','3'),
('REMINDER_ENABLED','true'),
('REMINDER_HOURS_BEFORE','12'),
('SEKOLAH','SDIT Insan Rabbani Malili'),
('STORAGE_QUOTA_MB_PER_UNIT','0'),
('UPLOAD_DIR','/var/www/persawi/uploads'),
('USER_COUNTER','0');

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
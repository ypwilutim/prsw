-- Migration: Add R2 dual-storage tracking columns to media table
-- Run this on production database to enable Local + Cloudflare R2 dual-mode storage
-- Preserves ALL existing data

USE persawi_media;

-- Step 1: Add new columns for R2 tracking (if not exist)
ALTER TABLE media 
  ADD COLUMN IF NOT EXISTS local_path TEXT DEFAULT NULL COMMENT 'Path to original file on local server (/uploads/...)' AFTER filename,
  ADD COLUMN IF NOT EXISTS original_size_bytes BIGINT UNSIGNED DEFAULT 0 COMMENT 'Size of original uncompressed file' AFTER local_path,
  ADD COLUMN IF NOT EXISTS r2_key VARCHAR(512) DEFAULT NULL COMMENT 'R2 object key (path in bucket)' AFTER original_size_bytes,
  ADD COLUMN IF NOT EXISTS r2_url TEXT DEFAULT NULL COMMENT 'Public R2 URL for compressed file' AFTER r2_key,
  ADD COLUMN IF NOT EXISTS r2_status ENUM('pending','uploading','completed','failed','skipped') DEFAULT 'pending' COMMENT 'R2 upload status' AFTER r2_url,
  ADD COLUMN IF NOT EXISTS r2_error TEXT DEFAULT NULL COMMENT 'Error message if R2 upload failed' AFTER r2_status,
  ADD COLUMN IF NOT EXISTS compressed_size_bytes BIGINT UNSIGNED DEFAULT 0 COMMENT 'Size of compressed file uploaded to R2' AFTER r2_error,
  ADD COLUMN IF NOT EXISTS compression_attempts INT UNSIGNED DEFAULT 0 COMMENT 'Number of compression/upload attempts' AFTER compressed_size_bytes,
  ADD COLUMN IF NOT EXISTS last_compression_at DATETIME DEFAULT NULL COMMENT 'Timestamp of last compression attempt' AFTER compression_attempts;

-- Step 2: Create index for R2 status queries
CREATE INDEX IF NOT EXISTS idx_r2_status ON media (r2_status);
CREATE INDEX IF NOT EXISTS idx_local_path ON media (local_path);

-- Step 3: Migrate existing data - populate local_path from existing drive_url/file_id
UPDATE media SET 
  local_path = CASE 
    WHEN storage_type = 'local' AND file_id != '' AND file_id IS NOT NULL THEN CONCAT('/uploads/', file_id)
    WHEN storage_type = 'r2' AND drive_url != '' AND drive_url IS NOT NULL AND drive_url LIKE '/uploads/%' THEN drive_url
    ELSE NULL
  END,
  original_size_bytes = COALESCE(size_bytes, 0),
  r2_status = CASE 
    WHEN storage_type = 'r2' AND drive_url != '' AND drive_url IS NOT NULL AND drive_url LIKE 'https://%' THEN 'completed'
    ELSE 'pending'
  END,
  r2_key = CASE 
    WHEN storage_type = 'r2' AND file_id != '' AND file_id IS NOT NULL THEN file_id
    ELSE NULL
  END,
  r2_url = CASE 
    WHEN storage_type = 'r2' AND drive_url != '' AND drive_url IS NOT NULL AND drive_url LIKE 'https://%' THEN drive_url
    ELSE NULL
  END
WHERE local_path IS NULL OR r2_status = 'pending';

-- Step 4: Verify migration
SELECT id, filename, storage_type, local_path, original_size_bytes, r2_key, r2_url, r2_status, r2_error 
FROM media 
LIMIT 20;

-- Step 5: (Optional) After verification, you can drop old unused columns:
-- ALTER TABLE media 
--   DROP COLUMN drive_url,
--   DROP COLUMN file_id,
--   DROP COLUMN storage_type,
--   DROP COLUMN size_bytes,
--   DROP COLUMN status,
--   DROP COLUMN review_note,
--   DROP COLUMN reviewed_by,
--   DROP COLUMN reviewed_at,
--   DROP COLUMN deleted_at,
--   DROP COLUMN deleted_by,
--   DROP COLUMN updated_at,
--   DROP COLUMN poster_url,
--   DROP COLUMN checksum;
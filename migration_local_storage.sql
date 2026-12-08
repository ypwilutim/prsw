-- Migration: Update media table for local-only storage
-- Run this on production database to migrate from R2/Drive schema to local-only schema
-- Preserves ALL existing data

USE persawi_media;

-- Step 1: Add new columns (if not exist)
ALTER TABLE media 
  ADD COLUMN file_path TEXT DEFAULT NULL AFTER filename,
  ADD COLUMN file_size BIGINT UNSIGNED DEFAULT 0 AFTER file_path,
  ADD COLUMN mime_type VARCHAR(128) DEFAULT '' AFTER file_size;

-- Step 2: Migrate data from old columns to new columns
UPDATE media SET 
  file_path = CASE 
    WHEN storage_type = 'r2' AND drive_url != '' AND drive_url IS NOT NULL THEN drive_url
    WHEN storage_type = 'local' AND file_id != '' AND file_id IS NOT NULL THEN CONCAT('/uploads/', file_id)
    ELSE NULL
  END,
  file_size = COALESCE(size_bytes, 0),
  mime_type = COALESCE(
    CASE 
      WHEN filetype = 'video' THEN 'video/mp4'
      ELSE 'image/jpeg'
    END, '');

-- Step 3: Verify migration
SELECT id, filename, storage_type, drive_url, file_id, file_path, file_size 
FROM media 
WHERE file_path IS NOT NULL OR drive_url != '' OR file_id != ''
LIMIT 20;

-- Step 4: Drop old unused columns (only after verification!)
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

-- Step 5: Ensure keterangan, task_id, batch_id exist (from original schema)
-- These should already exist from original persawi_data_utama_2026-12-08_0824.sql
-- If not, add them:
-- ALTER TABLE media 
--   ADD COLUMN keterangan TEXT DEFAULT NULL AFTER mime_type,
--   ADD COLUMN task_id VARCHAR(64) DEFAULT NULL AFTER keterangan,
--   ADD COLUMN batch_id VARCHAR(64) DEFAULT '' AFTER task_id,
--   ADD COLUMN created_at DATETIME DEFAULT CURRENT_TIMESTAMP AFTER batch_id;
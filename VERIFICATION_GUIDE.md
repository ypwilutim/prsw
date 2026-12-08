# PERSAWI 2026 - Dual-Mode Media Storage (Local + Cloudflare R2)
## Implementation Summary & Verification Guide

---

## 🎯 What Was Implemented

### 1. Database Migration (`migrations/003_add_r2_dual_storage.sql`)
Added columns to `media` table for R2 tracking:
- `local_path` - Path to original file on local server (`/uploads/...`)
- `original_size_bytes` - Size of original uncompressed file
- `r2_key` - R2 object key (path in bucket)
- `r2_url` - Public R2 URL for compressed file
- `r2_status` - `pending|uploading|completed|failed|skipped`
- `r2_error` - Error message if R2 upload failed
- `compressed_size_bytes` - Size of compressed file uploaded to R2
- `compression_attempts` - Number of retry attempts
- `last_compression_at` - Timestamp of last attempt

### 2. R2 Utility Module (`src/utils/r2.js`)
- S3-compatible client for Cloudflare R2 using `@aws-sdk/client-s3`
- Upload, delete, and existence check functions
- Automatic public URL generation
- Credentials from `.env`

### 3. Media Processor Worker (`src/utils/mediaProcessor.js`)
- **Async background job queue** - doesn't block upload response
- **Image compression** via `sharp` (WebP, max 1920x1080, quality 80)
- **Video compression** via `ffmpeg` (H.264, max 1280x720, CRF 28) with availability check
- **Retry logic** - up to 3 attempts with exponential backoff
- **Error handling** - graceful degradation, never crashes server
- **Size limit enforcement** - respects `MAX_R2_MB` config

### 4. Updated Upload Route (`src/routes/media.js`)
- Saves **original file to local** immediately (fast response)
- Stores `local_path`, `original_size_bytes` in DB
- Sets `r2_status = 'pending'` and queues background job
- Returns immediately to user with local URL
- GET `/api/media` now returns:
  - `drive_url` (primary - R2 if ready, else local)
  - `local_url` (always available)
  - `r2_url` (when completed)
  - `r2_status` and `r2_error` for debugging

### 5. Updated Frontend (`public.html`)
- **Prioritizes R2 URL** (`r2_url`) for all media elements
- **Automatic fallback** via `onerror` handler to `local_url` → `drive_url`
- Works for both `<img>` and `<video>` elements
- Works in carousel (multiple images/videos per post)
- Visual indicators when fallback occurs

---

## 📋 Deployment Steps

### 1. Configure Environment
```bash
cp .env.example .env
# Edit .env with your R2 credentials:
# R2_ACCESS_KEY_ID=xxx
# R2_SECRET_ACCESS_KEY=xxx
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Run Database Migration
```bash
npm run db:migrate:r2
```

### 4. Verify ffmpeg (for video compression)
```bash
which ffmpeg
ffmpeg -version
# If not installed: apt-get install ffmpeg
```

### 5. Start Server
```bash
npm start
# or for development
npm run dev
```

---

## ✅ Verification Checklist

### Test A: Original file saved to local storage
1. Upload an image/video via the upload modal
2. Check server response: should return immediately with `local_url`
3. Verify file exists: `ls -la /var/www/persawi/uploads/...`
4. Verify DB: `SELECT id, filename, local_path, original_size_bytes FROM media WHERE id='...'`

### Test B: Compressed file uploaded to R2
1. Wait 5-30 seconds after upload (background job)
2. Check DB: `SELECT id, r2_key, r2_url, r2_status, compressed_size_bytes FROM media WHERE id='...'`
3. Verify `r2_status = 'completed'` and `r2_url` is populated
4. Open `r2_url` in browser - should load compressed version
5. Check R2 dashboard - object should exist in `persawi` bucket

### Test C: Public page loads from R2
1. Open `public.html` in browser
2. Open DevTools → Network tab
3. Refresh page - media requests should go to `pub-6f9614c3dba24c9e99943d678a420428.r2.dev`
4. Verify images load as WebP, videos as MP4

### Test D: Fallback to local when R2 fails
**Option 1: Simulate R2 failure**
- Temporarily rename `.env` R2 credentials
- Restart server
- Upload new media - should get `r2_status = 'failed'`
- Open `public.html` - media should load from local URLs

**Option 2: Network-level test**
- In DevTools, block `pub-6f9614c3dba24c9e99943d678a420428.r2.dev` domain
- Refresh `public.html`
- Media should automatically load from local server URLs

**Option 3: Delete R2 object manually**
- In R2 dashboard, delete an object
- Refresh `public.html` - should fallback to local

---

## 🔧 Configuration Options

| Config Key | Description | Default |
|------------|-------------|---------|
| `MAX_R2_MB` | Max file size for R2 upload | 2048 MB |
| `FORCE_R2_ALL` | Force all files to R2 (legacy) | true |
| `R2_BUCKET_NAME` | R2 bucket name | persawi |
| `R2_ACCOUNT_ID` | Cloudflare account ID | 9fb043e8e90c350cdc7fc24e45b3c524 |

### Image Compression (in mediaProcessor.js)
```javascript
quality: 80,           // WebP quality
maxWidth: 1920,        // Max width
maxHeight: 1080,       // Max height
format: 'webp'         // Output format
```

### Video Compression (in mediaProcessor.js)
```javascript
crf: 28,               // Quality (lower = better)
preset: 'medium',      // Encoding speed
maxWidth: 1280,        // Max width
maxHeight: 720,        // Max height
audioBitrate: '96k'    // Audio bitrate
```

---

## 📊 Monitoring & Debugging

### Check R2 Queue Status
```javascript
// In server console or via custom endpoint
mediaProcessor.queue    // Pending media IDs
mediaProcessor.processing  // Boolean
```

### Database Queries
```sql
-- All media with R2 status
SELECT id, filename, r2_status, r2_error, original_size_bytes, compressed_size_bytes 
FROM media ORDER BY timestamp DESC LIMIT 20;

-- Failed uploads needing retry
SELECT id, filename, r2_error, compression_attempts 
FROM media WHERE r2_status = 'failed' AND compression_attempts < 3;

-- Storage savings
SELECT 
  SUM(original_size_bytes) as total_original,
  SUM(compressed_size_bytes) as total_compressed,
  ROUND(100 - (SUM(compressed_size_bytes) / SUM(original_size_bytes) * 100), 1) as savings_pct
FROM media WHERE r2_status = 'completed';
```

### Logs to Watch
```
[MediaProcessor] Added MED-xxx to queue
[MediaProcessor] Successfully uploaded MED-xxx to R2: https://pub-... (123456 bytes)
[MediaProcessor] Video compression failed for MED-xxx: ffmpeg not available
[Media Fallback] r2 failed, trying fallback: https://local-server/uploads/...
```

---

## 🛡️ Error Handling & Resilience

1. **Upload never blocked** - Original saved locally first, R2 is async
2. **Graceful degradation** - If ffmpeg missing, videos skip compression (marked `skipped`)
3. **Retry with backoff** - 3 attempts, 5s/10s/15s delays
4. **Fallback chain** - R2 → Local → Drive/External URL
5. **No server crashes** - All errors caught and logged
6. **Manual retry** - Re-queue failed items: `mediaProcessor.addToQueue('MED-xxx')`

---

## 🔄 Rollback Plan

If issues arise:
1. Keep `.env` R2 credentials but set `FORCE_R2_ALL=false` in config table
2. Run migration to add columns (already done, non-destructive)
3. Old `drive_url`/`file_id` columns preserved for compatibility
4. Frontend automatically falls back to local URLs

---

## 📝 Files Created/Modified

| File | Status |
|------|--------|
| `migrations/003_add_r2_dual_storage.sql` | Created |
| `src/utils/r2.js` | Created |
| `src/utils/mediaProcessor.js` | Created |
| `src/routes/media.js` | Modified |
| `public.html` | Modified |
| `package.json` | Modified (+ @aws-sdk/client-s3) |
| `.env.example` | Created |
| `src/db/migrate_r2.js` | Created |

---

## 🚀 Next Steps (Optional Enhancements)

1. **Admin dashboard** - Show R2 queue status, retry failed uploads
2. **Webhook notifications** - Alert on persistent failures
3. **Batch reprocessing** - Re-compress existing media with new settings
4. **CDN integration** - Cloudflare Workers for image transformations
5. **Progress tracking** - Real-time upload/compression progress in UI
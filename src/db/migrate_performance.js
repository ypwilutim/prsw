const { pool } = require('../config/db');
require('dotenv').config();

async function addPerformanceIndexes() {
  console.log('Adding performance indexes...');
  
  const indexes = [
    // Composite index for media filtering + sorting
    {
      name: 'idx_media_status_timestamp',
      sql: 'CREATE INDEX idx_media_status_timestamp ON media (status, timestamp DESC)'
    },
    // Composite index for unit + status + timestamp (common filter)
    {
      name: 'idx_media_unit_status_timestamp',
      sql: 'CREATE INDEX idx_media_unit_status_timestamp ON media (unit, status, timestamp DESC)'
    },
    // Composite index for kategori + status + timestamp
    {
      name: 'idx_media_kategori_status_timestamp',
      sql: 'CREATE INDEX idx_media_kategori_status_timestamp ON media (kategori, status, timestamp DESC)'
    },
    // Covering index for batch_id lookups (stats)
    {
      name: 'idx_media_batch_id',
      sql: 'CREATE INDEX idx_media_batch_id ON media (batch_id)'
    }
  ];
  
  for (const idx of indexes) {
    try {
      await pool.execute(idx.sql);
      console.log(`✓ Created index: ${idx.name}`);
    } catch (error) {
      if (error.code === 'ER_DUP_KEYNAME' || error.message.includes('Duplicate key name')) {
        console.log(`⊘ Index already exists: ${idx.name}`);
      } else {
        console.error(`✗ Error creating ${idx.name}:`, error.message);
      }
    }
  }
  
  console.log('Performance indexes migration complete');
  await pool.end();
  process.exit(0);
}

addPerformanceIndexes().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
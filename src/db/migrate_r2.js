const { pool } = require('../config/db');
require('dotenv').config();
const fs = require('fs');
const path = require('path');

async function runMigration(migrationFile) {
  console.log(`Running migration: ${migrationFile}`);
  
  // Look in migrations folder (project root/migrations)
  const projectRoot = path.join(__dirname, '..', '..');
  const migrationPath = path.join(projectRoot, 'migrations', migrationFile);
  
  if (!fs.existsSync(migrationPath)) {
    console.error(`Migration file not found: ${migrationPath}`);
    process.exit(1);
  }

  const sql = fs.readFileSync(migrationPath, 'utf8');
  const statements = sql.split(';').filter(s => s.trim());

  for (const statement of statements) {
    const trimmed = statement.trim();
    if (!trimmed) continue;
    
    try {
      await pool.execute(trimmed);
      console.log('✓ Executed:', trimmed.split('\n')[0].substring(0, 80) + '...');
    } catch (error) {
      if (error.message.includes('Duplicate') || 
          error.message.includes('already exists') ||
          error.message.includes('Unknown column') && error.message.includes('ADD COLUMN')) {
        console.log('⊘ Skipped (already exists):', trimmed.split('\n')[0].substring(0, 80) + '...');
      } else {
        console.error('✗ Error:', error.message);
        console.error('Statement:', trimmed.substring(0, 200));
      }
    }
  }

  console.log('Migration complete');
  await pool.end();
  process.exit(0);
}

const migrationFile = process.argv[2] || '003_add_r2_dual_storage.sql';
runMigration(migrationFile).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool, withTransaction } from '../src/config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const migrationsDir = path.resolve(__dirname, '../db/migrations');

const runMigrations = async () => {
  console.log('🔄 Running database migrations...');

  // Ensure schema_migrations table exists
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      filename VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  const { rows: appliedRows } = await pool.query('SELECT filename FROM schema_migrations ORDER BY id ASC');
  const appliedSet = new Set(appliedRows.map((r) => r.filename));

  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

  if (files.length === 0) {
    console.log('ℹ️ No migration files found in db/migrations.');
    await pool.end();
    return;
  }

  let count = 0;
  for (const file of files) {
    if (appliedSet.has(file)) {
      continue;
    }

    console.log(`➡️  Applying migration: ${file}...`);
    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf-8');

    await withTransaction(async (client) => {
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
    });

    console.log(`✅ Applied migration: ${file}`);
    count++;
  }

  if (count === 0) {
    console.log('✅ Database is already up to date. No pending migrations.');
  } else {
    console.log(`🎉 Successfully applied ${count} migration(s).`);
  }

  await pool.end();
};

runMigrations().catch((err) => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});

import bcrypt from 'bcrypt';
import { pool } from '../src/config/db.js';

/**
 * Usage: node scripts/seed-admin.js <email> <password> [full_name]
 */
const seedAdmin = async () => {
  const emailArg = process.argv[2] || process.env.ADMIN_SEED_EMAIL;
  const passwordArg = process.argv[3] || process.env.ADMIN_SEED_PASSWORD;
  const fullName = process.argv[4] || process.env.ADMIN_SEED_NAME || 'Admin';

  if (!emailArg || !passwordArg) {
    console.error('Usage: node scripts/seed-admin.js <email> <password> [full_name]');
    process.exit(1);
  }

  const email = emailArg.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(passwordArg, 12);

  await pool.query(`DELETE FROM users WHERE role = 'admin'`);

  const { rows } = await pool.query(
    `INSERT INTO admins (full_name, email, password_hash, is_active, failed_login_count, locked_until)
     VALUES ($1, $2, $3, TRUE, 0, NULL)
     ON CONFLICT (email) DO UPDATE
       SET full_name = EXCLUDED.full_name,
           password_hash = EXCLUDED.password_hash,
           is_active = TRUE,
           failed_login_count = 0,
           locked_until = NULL,
           updated_at = now()
     RETURNING id, full_name, email, is_active, created_at`,
    [fullName, email, passwordHash]
  );

  console.log('✅ Admin record saved in admins table:', rows[0]);
  await pool.end();
};

seedAdmin().catch((err) => {
  console.error('❌ Admin seeding failed:', err);
  process.exit(1);
});

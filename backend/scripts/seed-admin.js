import bcrypt from 'bcrypt';
import { env } from '../src/config/env.js';
import { pool } from '../src/config/db.js';
import { normalizePhone } from '../src/utils/phone.js';

const seedAdmin = async () => {
  console.log('🔄 Checking / Seeding default admin user...');

  const normalizedPhone = normalizePhone(env.ADMIN_SEED_PHONE);

  // Check if admin with this phone or role already exists
  const { rows: existingRows } = await pool.query(
    `SELECT id, role, full_name, phone FROM users WHERE phone = $1 OR role = 'admin'`,
    [normalizedPhone]
  );

  if (existingRows.length > 0) {
    console.log(`ℹ️ Admin user already exists (${existingRows[0].full_name} - ${existingRows[0].phone}), skipping.`);
    await pool.end();
    return;
  }

  // Hash password with bcrypt cost 12
  const passwordHash = await bcrypt.hash(env.ADMIN_SEED_PASSWORD, 12);

  const { rows } = await pool.query(
    `INSERT INTO users (role, full_name, phone, password_hash, is_active)
     VALUES ('admin', $1, $2, $3, TRUE)
     RETURNING id, role, full_name, phone, created_at`,
    [env.ADMIN_SEED_NAME, normalizedPhone, passwordHash]
  );

  console.log('✅ Default admin user created successfully:');
  console.log({
    id: rows[0].id,
    role: rows[0].role,
    name: rows[0].full_name,
    phone: rows[0].phone,
    created_at: rows[0].created_at,
  });

  await pool.end();
};

seedAdmin().catch((err) => {
  console.error('❌ Admin seeding failed:', err);
  process.exit(1);
});

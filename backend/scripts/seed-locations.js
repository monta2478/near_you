import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool, withTransaction } from '../src/config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const locationsPath = path.resolve(__dirname, '../db/seeds/locations.json');

const seedLocations = async () => {
  console.log('🔄 Seeding locations from locations.json...');

  if (!fs.existsSync(locationsPath)) {
    throw new Error(`Seeds file not found at ${locationsPath}`);
  }

  const rawData = fs.readFileSync(locationsPath, 'utf-8');
  const locations = JSON.parse(rawData);

  if (!Array.isArray(locations) || locations.length === 0) {
    console.log('ℹ️ No locations found in locations.json.');
    await pool.end();
    return;
  }

  await withTransaction(async (client) => {
    for (const item of locations) {
      const { district, thana, area, lat, lng } = item;

      // 1. District
      await client.query(
        `INSERT INTO districts (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`,
        [district]
      );
      const { rows: distRows } = await client.query(
        `SELECT id FROM districts WHERE name = $1`,
        [district]
      );
      const districtId = distRows[0].id;

      // 2. Thana
      await client.query(
        `INSERT INTO thanas (district_id, name) VALUES ($1, $2) ON CONFLICT (district_id, name) DO NOTHING`,
        [districtId, thana]
      );
      const { rows: thanaRows } = await client.query(
        `SELECT id FROM thanas WHERE district_id = $1 AND name = $2`,
        [districtId, thana]
      );
      const thanaId = thanaRows[0].id;

      // 3. Area
      await client.query(
        `INSERT INTO areas (thana_id, name, latitude, longitude)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (thana_id, name) DO NOTHING`,
        [thanaId, area, lat, lng]
      );

      console.log(`📍 Seeded: District: ${district} -> Thana: ${thana} -> Area: ${area} (${lat}, ${lng})`);
    }
  });

  console.log('✅ Successfully seeded locations.');
  await pool.end();
};

seedLocations().catch((err) => {
  console.error('❌ Location seeding failed:', err);
  process.exit(1);
});

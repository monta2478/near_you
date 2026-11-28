import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle database client', err);
});

/**
 * Execute a parameterized query using pool
 * @param {string} text - SQL query with parameter markers ($1, $2)
 * @param {any[]} [params] - Array of query parameters
 */
export const query = (text, params) => {
  return pool.query(text, params);
};

/**
 * Execute a database transaction with atomic BEGIN / COMMIT / ROLLBACK
 * @param {(client: pg.PoolClient) => Promise<any>} callback
 * @returns {Promise<any>}
 */
export const withTransaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export default {
  pool,
  query,
  withTransaction,
};

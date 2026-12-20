import cron from 'node-cron';
import { query } from '../config/db.js';

let cronTask = null;

/**
 * Runs cleanup cycle:
 * 1. Delete refresh tokens expired > 7 days ago or revoked > 7 days ago
 * 2. Delete password resets older than 1 day
 */
export const runCleanupWorkerCycle = async () => {
  try {
    // 1. Clean refresh tokens (users + admins)
    const rtRes = await query(
      `DELETE FROM refresh_tokens
       WHERE expires_at < (now() - interval '7 days')
          OR (revoked_at IS NOT NULL AND revoked_at < (now() - interval '7 days'))`
    );

    const artRes = await query(
      `DELETE FROM admin_refresh_tokens
       WHERE expires_at < (now() - interval '7 days')
          OR (revoked_at IS NOT NULL AND revoked_at < (now() - interval '7 days'))`
    );

    // 2. Clean password resets
    const prRes = await query(
      `DELETE FROM password_resets
       WHERE created_at < (now() - interval '1 day')`
    );

    console.log(
      `[cleanupWorker] Cleaned up ${(rtRes.rowCount || 0) + (artRes.rowCount || 0)} refresh tokens and ${prRes.rowCount || 0} password resets.`
    );
  } catch (err) {
    console.error('[cleanupWorker] Execution error:', err.message);
  }
};

/**
 * Starts the cleanup worker cron (runs daily at midnight: 0 0 * * *)
 */
export const startCleanupWorker = () => {
  if (cronTask) return cronTask;

  cronTask = cron.schedule('0 0 * * *', async () => {
    await runCleanupWorkerCycle();
  });

  console.log('⏰ cleanupWorker scheduled (daily at 00:00).');
  return cronTask;
};

export const stopCleanupWorker = () => {
  if (cronTask) {
    cronTask.stop();
    cronTask = null;
    console.log('🛑 cleanupWorker stopped.');
  }
};

export default {
  startCleanupWorker,
  stopCleanupWorker,
  runCleanupWorkerCycle,
};

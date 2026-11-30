import cron from 'node-cron';
import { query, withTransaction } from '../config/db.js';
import { dispatchNext } from '../services/dispatch.service.js';

let isRunning = false;
let cronTask = null;

/**
 * Runs dispatch checks every 10 seconds:
 * 1. Finds expired sent offers (expires_at < now() FOR UPDATE SKIP LOCKED), marks them 'timeout', and triggers dispatchNext.
 * 2. Finds stale searching requests (expires_at < now()), marks them 'expired', and cancels any live sent offers.
 */
export const runDispatchWorkerCycle = async () => {
  if (isRunning) {
    return;
  }

  isRunning = true;

  try {
    // 1. Process expired sent offers
    // Claim expired dispatches using FOR UPDATE SKIP LOCKED
    const expiredDispatches = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `SELECT id, request_id
         FROM request_dispatches
         WHERE status = 'sent' AND expires_at < now()
         FOR UPDATE SKIP LOCKED`
      );

      if (rows.length === 0) {
        return [];
      }

      const ids = rows.map((r) => r.id);
      await client.query(
        `UPDATE request_dispatches
         SET status = 'timeout', responded_at = now()
         WHERE id = ANY($1::uuid[])`,
        [ids]
      );

      return rows;
    });

    // For each timed-out dispatch, attempt dispatchNext
    for (const d of expiredDispatches) {
      try {
        await dispatchNext(d.request_id);
      } catch (err) {
        console.error(`[dispatchWorker] Error dispatching next for request ${d.request_id}:`, err.message);
      }
    }

    // 2. Expire stale searching requests
    await withTransaction(async (client) => {
      const { rows: staleRequests } = await client.query(
        `UPDATE service_requests
         SET status = 'expired'
         WHERE status = 'searching' AND expires_at < now()
         RETURNING id`
      );

      if (staleRequests.length > 0) {
        const reqIds = staleRequests.map((r) => r.id);
        await client.query(
          `UPDATE request_dispatches
           SET status = 'cancelled', responded_at = now()
           WHERE request_id = ANY($1::uuid[]) AND status = 'sent'`,
          [reqIds]
        );
      }
    });
  } catch (error) {
    console.error('[dispatchWorker] Cycle execution error:', error.message);
  } finally {
    isRunning = false;
  }
};

/**
 * Starts the dispatch worker cron (runs every 10 seconds: * /10 * * * * *)
 */
export const startDispatchWorker = () => {
  if (cronTask) return cronTask;

  // 6-field cron expression for every 10 seconds: "*/10 * * * * *"
  cronTask = cron.schedule('*/10 * * * * *', async () => {
    await runDispatchWorkerCycle();
  });

  console.log('⏰ dispatchWorker scheduled (every 10 seconds).');
  return cronTask;
};

export const stopDispatchWorker = () => {
  if (cronTask) {
    cronTask.stop();
    cronTask = null;
    console.log('🛑 dispatchWorker stopped.');
  }
};

export default {
  startDispatchWorker,
  stopDispatchWorker,
  runDispatchWorkerCycle,
};

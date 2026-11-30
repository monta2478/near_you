import { app } from './app.js';
import { env } from './config/env.js';
import { pool } from './config/db.js';
import { startDispatchWorker, stopDispatchWorker } from './jobs/dispatchWorker.js';
import { startCleanupWorker, stopCleanupWorker } from './jobs/cleanupWorker.js';

let server;

const startServer = async () => {
  try {
    // Verify DB connectivity
    const client = await pool.connect();
    client.release();
    console.log('✅ Connected to PostgreSQL database successfully.');

    // Start background cron jobs (start from server.js only)
    if (env.NODE_ENV !== 'test') {
      startDispatchWorker();
      startCleanupWorker();
    }

    server = app.listen(env.PORT, () => {
      console.log(`🚀 NearYou backend API running in ${env.NODE_ENV} mode on port ${env.PORT}`);
      console.log(`   Health check: http://localhost:${env.PORT}/api/v1/health`);
    });
  } catch (err) {
    console.error('❌ Failed to connect to database or start server:', err.message);
    process.exit(1);
  }
};

const gracefulShutdown = (signal) => {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);

  // Stop background cron jobs
  stopDispatchWorker();
  stopCleanupWorker();

  if (server) {
    server.close(async () => {
      console.log('HTTP server closed.');
      try {
        await pool.end();
        console.log('PostgreSQL pool drained.');
      } catch (err) {
        console.error('Error during pool draining:', err);
      }
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

startServer();

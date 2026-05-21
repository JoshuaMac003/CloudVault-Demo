import app from './app.js';
import { connectDB, disconnectDB } from './config/database.js';
import { connectRedis, closeRedis } from './config/redis.js';
import { startEmailWorker, stopEmailWorker } from './jobs/emailWorker.js';
import { closeEmailQueue } from './queues/emailQueue.js';
import { env } from './config/env.js';
import logger from './utils/logger.js';
import { setShuttingDown } from './utils/shutdownState.js';

const GRACEFUL_SHUTDOWN_MS = Number(process.env.GRACEFUL_SHUTDOWN_MS) || 30_000;

const startServer = async () => {
  await connectDB();

  let emailWorkerRunning = false;

  try {
    await connectRedis();
    startEmailWorker();
    emailWorkerRunning = true;
  } catch (error) {
    logger.warn('Redis unavailable, running without cache/queue:', error.message);
  }

  const server = app.listen(env.port, () => {
    logger.info(`CloudVault API running on port ${env.port} [${env.nodeEnv}]`);
    logger.info(`API Docs: http://localhost:${env.port}/api/docs`);
  });

  let shutdownStarted = false;

  const gracefulShutdown = async (signal) => {
    if (shutdownStarted) return;
    shutdownStarted = true;
    setShuttingDown();
    logger.info(`${signal} received, shutting down gracefully`);

    const forceTimer = setTimeout(() => {
      logger.error(`Forced exit after ${GRACEFUL_SHUTDOWN_MS}ms`);
      process.exit(1);
    }, GRACEFUL_SHUTDOWN_MS);

    try {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      logger.info('HTTP server closed');

      if (emailWorkerRunning) {
        await stopEmailWorker();
      }
      await closeEmailQueue();

      await disconnectDB();
      await closeRedis();
    } catch (err) {
      logger.error('Error during shutdown:', err);
    } finally {
      clearTimeout(forceTimer);
    }
    process.exit(0);
  };

  process.once('SIGTERM', () => {
    void gracefulShutdown('SIGTERM');
  });
  process.once('SIGINT', () => {
    void gracefulShutdown('SIGINT');
  });
};

startServer().catch((err) => {
  logger.error('Failed to start server:', err);
  process.exit(1);
});

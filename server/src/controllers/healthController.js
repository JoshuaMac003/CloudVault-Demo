import mongoose from 'mongoose';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { pingRedisIfConnected } from '../config/redis.js';
import { isShuttingDown } from '../utils/shutdownState.js';

/**
 * @openapi
 * /health/live:
 *   get:
 *     summary: Liveness probe
 *     description: Returns 200 if the Node process is up. Does not check databases.
 *     tags: [Health]
 *     security: []
 *     responses:
 *       200:
 *         description: Process is live
 */
export const healthLive = asyncHandler(async (req, res) =>
  sendSuccess(res, { status: 'live' }, { meta: { uptimeSeconds: Math.floor(process.uptime()) } }));

/**
 * @openapi
 * /health/ready:
 *   get:
 *     summary: Readiness probe
 *     description: Returns 200 when MongoDB is connected and (if Redis was connected at startup) Redis responds to PING.
 *     tags: [Health]
 *     security: []
 *     responses:
 *       200:
 *         description: Ready to accept traffic
 *       503:
 *         description: Not ready (DB down, Redis down, or shutting down)
 */
export const healthReady = asyncHandler(async (req, res) => {
  if (isShuttingDown()) {
    return res.status(503).json({
      success: false,
      message: 'Server is shutting down',
      requestId: res.locals?.requestId ?? null,
      data: { checks: { shuttingDown: true } },
    });
  }

  const mongoOk = mongoose.connection.readyState === 1;
  const redisResult = await pingRedisIfConnected();
  const redisOk = redisResult.ok;

  const checks = {
    mongo: mongoOk,
    redis: redisResult.checked ? redisResult.pingOk : 'skipped',
  };

  if (mongoOk && redisOk) {
    return sendSuccess(res, { status: 'ready', checks });
  }

  return res.status(503).json({
    success: false,
    message: 'Service not ready',
    requestId: res.locals?.requestId ?? null,
    data: { checks },
  });
});

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Simple health (legacy)
 *     description: Lightweight OK response for backwards compatibility.
 *     tags: [Health]
 *     security: []
 *     responses:
 *       200:
 *         description: API process is running
 */
export const healthSummary = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    { status: 'ok' },
    {
      message: 'CloudVault API is running',
      meta: {
        timestamp: new Date().toISOString(),
        probes: { live: '/api/v1/health/live', ready: '/api/v1/health/ready' },
      },
    }
  ));

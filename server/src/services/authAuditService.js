import ActivityLog from '../models/ActivityLog.js';
import logger from '../utils/logger.js';

/**
 * Security-sensitive auth events (non-blocking).
 * user may be null for unknown-email login failures.
 */
export const logAuthAudit = async ({
  userId = null,
  action,
  ip,
  userAgent,
  metadata = {},
}) => {
  try {
    if (!userId) {
      logger.warn('Auth audit (no user)', { action, ip, ...metadata });
      return;
    }
    await ActivityLog.create({
      user: userId,
      action,
      resourceType: 'system',
      metadata,
      ipAddress: ip,
      userAgent,
    });
  } catch (err) {
    logger.debug('Auth audit log failed', { action, error: err.message });
  }
};

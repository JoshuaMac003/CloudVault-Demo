import ActivityLog from '../models/ActivityLog.js';

export const logActivity = async (userId, action, options = {}) => {
  try {
    await ActivityLog.create({
      user: userId,
      action,
      resourceType: options.resourceType || 'system',
      resourceId: options.resourceId,
      metadata: options.metadata || {},
      ipAddress: options.ip,
      userAgent: options.userAgent,
    });
  } catch {
    /* non-blocking */
  }
};

export const getRecentActivity = async (userId, limit = 20) =>
  ActivityLog.find({ user: userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

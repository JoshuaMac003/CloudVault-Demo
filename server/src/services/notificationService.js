import Notification from '../models/Notification.js';
import * as cacheService from './cacheService.js';

export const createNotification = async (userId, type, title, message, data = {}) => {
  const notification = await Notification.create({
    user: userId,
    type,
    title,
    message,
    data,
  });
  await cacheService.invalidateUserNotifications(userId);
  return notification;
};

export const getNotifications = async (userId, { page = 1, limit = 20, unreadOnly = false }) => {
  const query = { page, limit, unreadOnly };
  const cacheKey = await cacheService.getNotificationListCacheKey(userId, query);

  const cached = await cacheService.get(cacheKey);
  if (cached) return cached;

  const dbQuery = { user: userId };
  if (unreadOnly) dbQuery.isRead = false;

  const skip = (page - 1) * limit;
  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(dbQuery).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(dbQuery),
    Notification.countDocuments({ user: userId, isRead: false }),
  ]);

  const result = { notifications, total, unreadCount, page, pages: Math.ceil(total / limit) };

  await cacheService.set(cacheKey, result, cacheService.CACHE_TTL.NOTIFICATIONS);

  return result;
};

export const markAsRead = async (userId, notificationIds) => {
  await Notification.updateMany(
    { user: userId, _id: { $in: notificationIds } },
    { isRead: true, readAt: new Date() }
  );
  await cacheService.invalidateUserNotifications(userId);
};

export const markAllAsRead = async (userId) => {
  await Notification.updateMany({ user: userId, isRead: false }, { isRead: true, readAt: new Date() });
  await cacheService.invalidateUserNotifications(userId);
};

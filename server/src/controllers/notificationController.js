import { asyncHandler } from '../utils/asyncHandler.js';
import * as notificationService from '../services/notificationService.js';
import { sendMessage, sendPaginated } from '../utils/response.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.getNotifications(req.user._id, req.query);
  const { notifications, total, unreadCount, page, pages } = result;
  const limit = Number(req.query.limit) || 20;

  return sendPaginated(
    res,
    { notifications, unreadCount },
    { page, limit, total, pages }
  );
});

export const markRead = asyncHandler(async (req, res) => {
  const ids = req.body.ids || [req.params.id];
  await notificationService.markAsRead(req.user._id, ids);
  return sendMessage(res, 'Marked as read');
});

export const markAllRead = asyncHandler(async (req, res) => {
  await notificationService.markAllAsRead(req.user._id);
  return sendMessage(res, 'All marked as read');
});

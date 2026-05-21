import User from '../models/User.js';
import File from '../models/File.js';
import ActivityLog from '../models/ActivityLog.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getStorageProvider } from '../services/storage/index.js';
import * as storageQuota from '../services/storageQuotaService.js';
import { sendSuccess, sendPaginated, sendMessage } from '../utils/response.js';

export const getUsers = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const { search } = req.query;
  const filter = {};
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  return sendPaginated(res, { users }, { page, limit, total });
});

export const updateUser = asyncHandler(async (req, res) => {
  const { role, isActive, storageLimit } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  if (role) user.role = role;
  if (typeof isActive === 'boolean') user.isActive = isActive;
  if (storageLimit) user.storageLimit = storageLimit;
  await user.save();

  return sendSuccess(res, { user });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (user._id.equals(req.user._id)) throw ApiError.badRequest('Cannot delete yourself');

  user.isActive = false;
  await user.save();

  return sendMessage(res, 'User deactivated');
});

export const getAllFiles = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const { search } = req.query;
  const filter = { isDeleted: false };
  if (search) filter.$text = { $search: search };

  const skip = (page - 1) * limit;
  const [files, total] = await Promise.all([
    File.find(filter).populate('owner', 'name email').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    File.countDocuments(filter),
  ]);

  return sendPaginated(res, { files }, { page, limit, total });
});

export const moderateFile = asyncHandler(async (req, res) => {
  const file = await File.findById(req.params.id);
  if (!file) throw ApiError.notFound('File not found');

  const storage = getStorageProvider();
  if (file.publicId) await storage.delete(file.publicId).catch(() => {});

  await storageQuota.releaseStorageBytes(file.owner, file.size);
  await File.deleteOne({ _id: file._id });
  return sendMessage(res, 'File removed');
});

export const getSystemStats = asyncHandler(async (req, res) => {
  const [userCount, fileCount, totalStorage, recentSignups, activityCount] = await Promise.all([
    User.countDocuments({ isActive: true }),
    File.countDocuments({ isDeleted: false }),
    File.aggregate([{ $match: { isDeleted: false } }, { $group: { _id: null, total: { $sum: '$size' } } }]),
    User.countDocuments({ createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } }),
    ActivityLog.countDocuments({ createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
  ]);

  return sendSuccess(res, {
    userCount,
    fileCount,
    totalStorage: totalStorage[0]?.total || 0,
    recentSignups,
    activityCount24h: activityCount,
  });
});

export const getActivityLogs = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 50;
  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    ActivityLog.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ActivityLog.countDocuments(),
  ]);

  return sendPaginated(res, { logs }, { page, limit, total });
});

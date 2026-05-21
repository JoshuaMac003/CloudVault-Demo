import File from '../models/File.js';
import Folder from '../models/Folder.js';
import ActivityLog from '../models/ActivityLog.js';
import SharedLink from '../models/SharedLink.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalFiles,
    totalFolders,
    starredFiles,
    trashedFiles,
    recentFiles,
    recentActivity,
    uploadsByDay,
    typeBreakdown,
    totalDownloads,
    activeShares,
  ] = await Promise.all([
    File.countDocuments({ owner: userId, isDeleted: false }),
    Folder.countDocuments({ owner: userId, isDeleted: false }),
    File.countDocuments({ owner: userId, isStarred: true, isDeleted: false }),
    File.countDocuments({ owner: userId, isDeleted: true }),
    File.find({ owner: userId, isDeleted: false })
      .sort({ createdAt: -1 })
      .limit(8)
      .select('name mimeType size thumbnailUrl createdAt')
      .lean(),
    ActivityLog.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    File.aggregate([
      { $match: { owner: userId, isDeleted: false, createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
          size: { $sum: '$size' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    File.aggregate([
      { $match: { owner: userId, isDeleted: false } },
      {
        $group: {
          _id: {
            $switch: {
              branches: [
                { case: { $regexMatch: { input: '$mimeType', regex: /^image/ } }, then: 'Images' },
                { case: { $regexMatch: { input: '$mimeType', regex: /^video/ } }, then: 'Videos' },
                { case: { $regexMatch: { input: '$mimeType', regex: /^audio/ } }, then: 'Audio' },
                { case: { $regexMatch: { input: '$mimeType', regex: /^application\/pdf/ } }, then: 'Documents' },
              ],
              default: 'Other',
            },
          },
          count: { $sum: 1 },
          size: { $sum: '$size' },
        },
      },
    ]),
    File.aggregate([
      { $match: { owner: userId, isDeleted: false } },
      { $group: { _id: null, total: { $sum: '$downloadCount' } } },
    ]),
    SharedLink.countDocuments({ owner: userId, isActive: true }),
  ]);

  const storageUsed = req.user.storageUsed;
  const storageLimit = req.user.storageLimit;
  const storagePercent = Math.round((storageUsed / storageLimit) * 100);

  return sendSuccess(res, {
    stats: {
      totalFiles,
      totalFolders,
      starredFiles,
      trashedFiles,
      totalDownloads: totalDownloads[0]?.total || 0,
      activeShares,
      storageUsed,
      storageLimit,
      storagePercent,
    },
    recentFiles,
    recentActivity,
    uploadsByDay,
    typeBreakdown,
  });
});

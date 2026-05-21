import File from '../models/File.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getStorageProvider } from '../services/storage/index.js';
import { env } from '../config/env.js';
import { logActivity } from '../services/activityService.js';
import { createNotification } from '../services/notificationService.js';
import * as cacheService from '../services/cacheService.js';
import * as storageQuota from '../services/storageQuotaService.js';
import { addEmailJob } from '../queues/emailQueue.js';
import { sendSuccess, sendCreated, sendMessage, sendPaginated, sendCached } from '../utils/response.js';
import * as uploadValidation from '../services/uploadValidationService.js';

const buildFileQuery = (userId, query) => {
  const filter = { owner: userId };

  if (query.trashed) {
    filter.isDeleted = true;
  } else {
    filter.isDeleted = false;
  }

  if (query.starred) filter.isStarred = true;

  if (query.folderId && query.folderId !== 'root') {
    filter.folder = query.folderId;
  } else if (!query.trashed && query.folderId === 'root') {
    filter.folder = null;
  }

  if (query.search) {
    filter.$text = { $search: query.search };
  }

  if (query.type) {
    const typeMap = {
      image: /^image\//,
      video: /^video\//,
      audio: /^audio\//,
      document: /^(application\/pdf|application\/msword|application\/vnd\.)/,
      archive: /^application\/(zip|x-rar|x-7z)/,
    };
    if (typeMap[query.type]) filter.mimeType = typeMap[query.type];
    else if (query.type === 'other') {
      filter.mimeType = { $not: /^(image|video|audio|application\/(pdf|zip))/ };
    }
  }

  return filter;
};

export const getFiles = asyncHandler(async (req, res) => {
  const { page, limit, sort, order, ...filters } = req.query;
  const cacheKey = await cacheService.getFileListCacheKey(req.user._id, req.query);
  const cached = await cacheService.get(cacheKey);
  if (cached) return sendCached(res, cached);

  const filter = buildFileQuery(req.user._id, filters);
  const skip = (page - 1) * limit;
  const sortObj = { [sort]: order === 'asc' ? 1 : -1 };

  const [files, total] = await Promise.all([
    File.find(filter).sort(sortObj).skip(skip).limit(limit).lean(),
    File.countDocuments(filter),
  ]);

  const pages = Math.ceil(total / limit);
  const cachePayload = {
    data: { files, total, page, pages },
    meta: { page, limit, total, pages },
  };

  await cacheService.set(cacheKey, cachePayload, cacheService.CACHE_TTL.FILE_LIST);

  return sendPaginated(res, { files, total }, { page, limit, total, pages });
});

export const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('No file provided');

  const ua = req.get('user-agent');
  const { effectiveMime, detectedMime } = await uploadValidation.validateUploadBuffer({
    buffer: req.file.buffer,
    declaredMime: req.file.mimetype,
    originalFilename: req.file.originalname,
    userId: req.user._id,
    ip: req.ip,
    userAgent: ua,
  });

  const reserveSize = req.file.buffer.length;
  const { ok: reserved } = await storageQuota.reserveStorageBytes(req.user._id, reserveSize);
  if (!reserved) {
    throw ApiError.badRequest('Storage limit exceeded');
  }

  let quotaHeld = reserveSize;
  let publicId = null;
  const storage = getStorageProvider();

  try {
    const resourceType = effectiveMime.startsWith('video')
      ? 'video'
      : effectiveMime.startsWith('image')
        ? 'image'
        : 'auto';

    const result = await storage.upload(req.file.buffer, {
      folder: `cloudvault/${req.user._id}`,
      filename: req.file.originalname,
      mimeType: effectiveMime,
      resourceType,
    });

    publicId = result.publicId;
    const actualSize = Number(result.size) > 0 ? Number(result.size) : reserveSize;

    if (actualSize > reserveSize) {
      const extra = actualSize - reserveSize;
      const { ok: extraOk } = await storageQuota.reserveStorageBytes(req.user._id, extra);
      if (!extraOk) {
        const rt = effectiveMime.startsWith('video') ? 'video' : 'image';
        if (publicId) await storage.delete(publicId, rt).catch(() => {});
        await storageQuota.releaseStorageBytes(req.user._id, reserveSize);
        quotaHeld = 0;
        throw ApiError.badRequest('Storage limit exceeded');
      }
      quotaHeld = actualSize;
    } else if (actualSize < reserveSize) {
      await storageQuota.releaseStorageBytes(req.user._id, reserveSize - actualSize);
      quotaHeld = actualSize;
    }

    const file = await File.create({
      name: req.file.originalname,
      originalName: req.file.originalname,
      mimeType: effectiveMime,
      size: actualSize,
      url: result.url,
      publicId: result.publicId,
      thumbnailUrl: result.thumbnailUrl,
      owner: req.user._id,
      folder: req.body.folderId || null,
      storageProvider: env.storage.provider,
      metadata: {
        width: result.width,
        height: result.height,
        declaredMime: req.file.mimetype,
        detectedMime: detectedMime || undefined,
      },
      versions: [{
        version: 1,
        url: result.url,
        publicId: result.publicId,
        size: actualSize,
        uploadedBy: req.user._id,
      }],
    });

    await cacheService.invalidateUserFiles(req.user._id);
    await logActivity(req.user._id, 'upload', {
      resourceType: 'file',
      resourceId: file._id,
      metadata: { name: file.name, size: file.size, mimeType: effectiveMime },
      ip: req.ip,
      userAgent: ua,
    });

    await createNotification(req.user._id, 'file_upload', 'File Uploaded', `"${file.name}" uploaded successfully`, { fileId: file._id });

    const user = await User.findById(req.user._id);
    if (user?.preferences?.emailNotifications) {
      await addEmailJob('upload', { userId: user._id, fileName: file.name });
    }

    return sendCreated(res, { file });
  } catch (err) {
    if (quotaHeld > 0) {
      await storageQuota.releaseStorageBytes(req.user._id, quotaHeld);
    }
    if (publicId) {
      const rt = effectiveMime.startsWith('video') ? 'video' : 'image';
      await storage.delete(publicId, rt).catch(() => {});
    }
    throw err;
  }
});

export const uploadChunk = asyncHandler(async (req, res) => {
  const { uploadId, chunkIndex, totalChunks, fileName, mimeType, folderId } = req.body;

  if (!req.file) throw ApiError.badRequest('Chunk data required');

  const redis = (await import('../config/redis.js')).getRedis();
  const chunkKey = `chunk:${req.user._id}:${uploadId}:${chunkIndex}`;
  await redis.set(chunkKey, req.file.buffer.toString('base64'), 'EX', 3600);

  const received = await redis.incr(`chunk:meta:${req.user._id}:${uploadId}:count`);

  if (received < parseInt(totalChunks, 10)) {
    return sendSuccess(res, { chunkIndex, received }, { message: 'Chunk received' });
  }

  const chunks = [];
  for (let i = 0; i < totalChunks; i++) {
    const data = await redis.get(`chunk:${req.user._id}:${uploadId}:${i}`);
    if (!data) throw ApiError.badRequest(`Missing chunk ${i}`);
    chunks.push(Buffer.from(data, 'base64'));
    await redis.del(`chunk:${req.user._id}:${uploadId}:${i}`);
  }

  const buffer = Buffer.concat(chunks);
  await redis.del(`chunk:meta:${req.user._id}:${uploadId}:count`);

  req.file = { buffer, originalname: fileName, mimetype: mimeType, size: buffer.length };
  req.body.folderId = folderId;
  return uploadFile(req, res);
});

export const getFile = asyncHandler(async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user._id });
  if (!file) throw ApiError.notFound('File not found');
  return sendSuccess(res, { file });
});

export const renameFile = asyncHandler(async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user._id, isDeleted: false });
  if (!file) throw ApiError.notFound('File not found');

  file.name = req.body.name;
  await file.save();
  await cacheService.invalidateUserFiles(req.user._id);
  await logActivity(req.user._id, 'rename', { resourceType: 'file', resourceId: file._id });

  return sendSuccess(res, { file });
});

export const moveFile = asyncHandler(async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user._id, isDeleted: false });
  if (!file) throw ApiError.notFound('File not found');

  file.folder = req.body.folderId || null;
  await file.save();
  await cacheService.invalidateUserFiles(req.user._id);
  await logActivity(req.user._id, 'move', { resourceType: 'file', resourceId: file._id });

  return sendSuccess(res, { file });
});

export const deleteFile = asyncHandler(async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user._id });
  if (!file) throw ApiError.notFound('File not found');

  file.isDeleted = true;
  file.deletedAt = new Date();
  await file.save();
  await cacheService.invalidateUserFiles(req.user._id);
  await logActivity(req.user._id, 'delete', { resourceType: 'file', resourceId: file._id });

  return sendMessage(res, 'File moved to trash');
});

export const restoreFile = asyncHandler(async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user._id, isDeleted: true });
  if (!file) throw ApiError.notFound('File not found in trash');

  file.isDeleted = false;
  file.deletedAt = null;
  await file.save();
  await cacheService.invalidateUserFiles(req.user._id);
  await logActivity(req.user._id, 'restore', { resourceType: 'file', resourceId: file._id });

  return sendSuccess(res, { file });
});

export const permanentDelete = asyncHandler(async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user._id });
  if (!file) throw ApiError.notFound('File not found');

  const storage = getStorageProvider();
  if (file.publicId) {
    const resourceType = file.mimeType.startsWith('video') ? 'video' : 'image';
    await storage.delete(file.publicId, resourceType).catch(() => {});
  }

  await storageQuota.releaseStorageBytes(file.owner, file.size);
  await File.deleteOne({ _id: file._id });
  await cacheService.invalidateUserFiles(req.user._id);

  return sendMessage(res, 'File permanently deleted');
});

export const toggleStar = asyncHandler(async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user._id, isDeleted: false });
  if (!file) throw ApiError.notFound('File not found');

  file.isStarred = !file.isStarred;
  await file.save();
  await logActivity(req.user._id, file.isStarred ? 'star' : 'unstar', { resourceType: 'file', resourceId: file._id });

  return sendSuccess(res, { file });
});

export const downloadFile = asyncHandler(async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user._id, isDeleted: false });
  if (!file) throw ApiError.notFound('File not found');

  file.downloadCount += 1;
  await file.save();
  await logActivity(req.user._id, 'download', { resourceType: 'file', resourceId: file._id });

  return sendSuccess(res, { url: file.url, name: file.name });
});

export const bulkAction = asyncHandler(async (req, res) => {
  const { fileIds, action, folderId } = req.body;
  const query = { _id: { $in: fileIds }, owner: req.user._id };

  let update = {};
  switch (action) {
    case 'delete':
      update = { isDeleted: true, deletedAt: new Date() };
      break;
    case 'restore':
      update = { isDeleted: false, deletedAt: null };
      query.isDeleted = true;
      break;
    case 'star':
      update = { isStarred: true };
      break;
    case 'unstar':
      update = { isStarred: false };
      break;
    case 'move':
      update = { folder: folderId || null };
      break;
    default:
      throw ApiError.badRequest('Invalid action');
  }

  const result = await File.updateMany(query, update);
  await cacheService.invalidateUserFiles(req.user._id);
  await logActivity(req.user._id, 'bulk_delete', { metadata: { action, count: result.modifiedCount } });

  return sendSuccess(res, { modified: result.modifiedCount });
});

export const getFileVersions = asyncHandler(async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user._id }).select('versions currentVersion name');
  if (!file) throw ApiError.notFound('File not found');
  return sendSuccess(res, { versions: file.versions, currentVersion: file.currentVersion });
});

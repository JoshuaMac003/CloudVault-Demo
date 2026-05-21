import bcrypt from 'bcryptjs';
import SharedLink from '../models/SharedLink.js';
import File from '../models/File.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logActivity } from '../services/activityService.js';
import { createNotification } from '../services/notificationService.js';
import { addEmailJob } from '../queues/emailQueue.js';
import { env } from '../config/env.js';
import { sendSuccess, sendCreated, sendMessage } from '../utils/response.js';
import * as shareLinkService from '../services/shareLinkService.js';
import { LINK_STATUS } from '../services/shareLinkService.js';

export const createShareLink = asyncHandler(async (req, res) => {
  const file = await File.findOne({ _id: req.params.fileId, owner: req.user._id, isDeleted: false });
  if (!file) throw ApiError.notFound('File not found');

  const { expiresAt, password, visibility, maxDownloads, notifyEmail } = req.body;

  if (expiresAt && new Date(expiresAt).getTime() <= Date.now()) {
    throw ApiError.badRequest('Expiration must be in the future');
  }

  let hashedPassword;
  if (password) {
    hashedPassword = await bcrypt.hash(password, 10);
  }

  const link = await SharedLink.create({
    file: file._id,
    owner: req.user._id,
    expiresAt: expiresAt || null,
    password: hashedPassword,
    visibility,
    maxDownloads,
  });

  const shareUrl = `${env.clientUrl}/share/${link.token}`;

  await logActivity(req.user._id, 'share', {
    resourceType: 'share',
    resourceId: link._id,
    metadata: { fileName: file.name },
  });

  await createNotification(req.user._id, 'file_shared', 'File Shared', `You shared "${file.name}"`, { fileId: file._id, linkId: link._id });

  if (notifyEmail) {
    await addEmailJob('fileShared', {
      email: notifyEmail,
      sharerName: req.user.name,
      fileName: file.name,
      shareUrl,
    });
  }

  return sendCreated(res, {
    link: { ...link.toObject(), shareUrl, hasPassword: !!password },
  });
});

export const getShareLinks = asyncHandler(async (req, res) => {
  const links = await SharedLink.find({ owner: req.user._id })
    .populate('file', 'name mimeType size thumbnailUrl')
    .sort({ createdAt: -1 })
    .lean();

  const linksWithStatus = links.map((link) => {
    const { status } = shareLinkService.evaluateLinkStatus(link);
    return { ...link, status, expired: status === LINK_STATUS.EXPIRED };
  });

  return sendSuccess(res, { links: linksWithStatus });
});

export const revokeShareLink = asyncHandler(async (req, res) => {
  const link = await SharedLink.findOne({ _id: req.params.id, owner: req.user._id });
  if (!link) throw ApiError.notFound('Share link not found');

  link.isActive = false;
  await link.save();

  return sendMessage(res, 'Share link revoked');
});

/**
 * Requires validateShareLink('access') — link already validated as ACTIVE.
 */
export const accessSharedFile = asyncHandler(async (req, res) => {
  const link = req.shareLink;

  if (link.password) {
    const { password } = req.body;
    if (!password || !(await bcrypt.compare(password, link.password))) {
      throw ApiError.unauthorized('Password required or incorrect');
    }
  }

  await shareLinkService.recordAccess(link);

  if (link.owner) {
    await logActivity(link.owner, 'link_access', {
      resourceType: 'share',
      resourceId: link._id,
      ip: req.ip,
    });
  }

  return sendSuccess(res, {
    file: shareLinkService.toFileAccessDto(link.file),
  });
});

/**
 * Requires validateShareLink('info') — returns metadata even when expired (no file URL).
 */
export const getShareInfo = asyncHandler(async (req, res) => {
  const link = req.shareLink;
  const status = req.shareLinkStatus;

  return sendSuccess(res, shareLinkService.toShareInfoDto(link, status));
});

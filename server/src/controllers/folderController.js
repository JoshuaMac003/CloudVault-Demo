import Folder from '../models/Folder.js';
import File from '../models/File.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logActivity } from '../services/activityService.js';
import * as cacheService from '../services/cacheService.js';
import { sendSuccess, sendCreated, sendMessage } from '../utils/response.js';

export const getFolders = asyncHandler(async (req, res) => {
  const { parentId, trashed } = req.query;
  const filter = { owner: req.user._id, isDeleted: trashed === 'true' };

  if (parentId) filter.parent = parentId;
  else if (!trashed) filter.parent = null;

  const folders = await Folder.find(filter).sort({ name: 1 }).lean();
  return sendSuccess(res, { folders });
});

export const createFolder = asyncHandler(async (req, res) => {
  const { name, parentId, color } = req.body;

  let path = '/';
  if (parentId) {
    const parent = await Folder.findOne({ _id: parentId, owner: req.user._id, isDeleted: false });
    if (!parent) throw ApiError.notFound('Parent folder not found');
    path = `${parent.path}${parent.name}/`;
  }

  const existing = await Folder.findOne({ owner: req.user._id, name, parent: parentId || null, isDeleted: false });
  if (existing) throw ApiError.conflict('Folder already exists');

  const folder = await Folder.create({
    name,
    owner: req.user._id,
    parent: parentId || null,
    path,
    color,
  });

  await logActivity(req.user._id, 'folder_create', { resourceType: 'folder', resourceId: folder._id });
  await cacheService.invalidateUserFiles(req.user._id);

  return sendCreated(res, { folder });
});

export const renameFolder = asyncHandler(async (req, res) => {
  const folder = await Folder.findOne({ _id: req.params.id, owner: req.user._id, isDeleted: false });
  if (!folder) throw ApiError.notFound('Folder not found');

  folder.name = req.body.name;
  await folder.save();
  return sendSuccess(res, { folder });
});

export const deleteFolder = asyncHandler(async (req, res) => {
  const folder = await Folder.findOne({ _id: req.params.id, owner: req.user._id });
  if (!folder) throw ApiError.notFound('Folder not found');

  folder.isDeleted = true;
  folder.deletedAt = new Date();
  await folder.save();

  await File.updateMany({ folder: folder._id }, { isDeleted: true, deletedAt: new Date() });
  await Folder.updateMany({ parent: folder._id }, { isDeleted: true, deletedAt: new Date() });

  await logActivity(req.user._id, 'folder_delete', { resourceType: 'folder', resourceId: folder._id });
  return sendMessage(res, 'Folder moved to trash');
});

export const restoreFolder = asyncHandler(async (req, res) => {
  const folder = await Folder.findOne({ _id: req.params.id, owner: req.user._id, isDeleted: true });
  if (!folder) throw ApiError.notFound('Folder not found');

  folder.isDeleted = false;
  folder.deletedAt = null;
  await folder.save();

  return sendSuccess(res, { folder });
});

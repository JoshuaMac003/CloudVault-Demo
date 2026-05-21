import Joi from 'joi';

export const renameFileSchema = Joi.object({
  name: Joi.string().min(1).max(500).required(),
});

export const moveFileSchema = Joi.object({
  folderId: Joi.string().hex().length(24).allow(null),
});

export const fileQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().valid('name', 'size', 'createdAt', 'updatedAt').default('createdAt'),
  order: Joi.string().valid('asc', 'desc').default('desc'),
  search: Joi.string().allow('').max(200),
  type: Joi.string().valid('image', 'video', 'audio', 'document', 'archive', 'other'),
  folderId: Joi.string().hex().length(24).allow('root', null),
  starred: Joi.boolean(),
  trashed: Joi.boolean().default(false),
});

export const bulkActionSchema = Joi.object({
  fileIds: Joi.array().items(Joi.string().hex().length(24)).min(1).max(50).required(),
  action: Joi.string().valid('delete', 'restore', 'star', 'unstar', 'move').required(),
  folderId: Joi.string().hex().length(24).allow(null),
});

export const shareLinkSchema = Joi.object({
  expiresAt: Joi.date().greater('now').allow(null),
  password: Joi.string().min(4).max(50).allow(null, ''),
  visibility: Joi.string().valid('public', 'private').default('private'),
  maxDownloads: Joi.number().integer().min(1).allow(null),
  notifyEmail: Joi.string().email().allow(null, ''),
});

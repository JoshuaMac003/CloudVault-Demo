import Joi from 'joi';

export const createFolderSchema = Joi.object({
  name: Joi.string().min(1).max(255).required(),
  parentId: Joi.string().hex().length(24).allow(null),
  color: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/).default('#6366f1'),
});

export const renameFolderSchema = Joi.object({
  name: Joi.string().min(1).max(255).required(),
});

import { Router } from 'express';
import * as fileController from '../controllers/fileController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadSingle } from '../middleware/upload.js';
import { uploadLimiter } from '../middleware/rateLimiter.js';
import {
  renameFileSchema,
  moveFileSchema,
  fileQuerySchema,
  bulkActionSchema,
} from '../validators/file.validator.js';

const router = Router();

router.use(protect);

router.get('/', validate(fileQuerySchema, 'query'), fileController.getFiles);
router.post('/upload', uploadLimiter, uploadSingle, fileController.uploadFile);
router.post('/upload/chunk', uploadLimiter, uploadChunkMiddleware, fileController.uploadChunk);
router.post('/bulk', validate(bulkActionSchema), fileController.bulkAction);
router.get('/:id', fileController.getFile);
router.get('/:id/versions', fileController.getFileVersions);
router.get('/:id/download', fileController.downloadFile);
router.patch('/:id/rename', validate(renameFileSchema), fileController.renameFile);
router.patch('/:id/move', validate(moveFileSchema), fileController.moveFile);
router.patch('/:id/star', fileController.toggleStar);
router.delete('/:id', fileController.deleteFile);
router.post('/:id/restore', fileController.restoreFile);
router.delete('/:id/permanent', fileController.permanentDelete);

export default router;

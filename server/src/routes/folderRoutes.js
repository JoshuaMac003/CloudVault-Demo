import { Router } from 'express';
import * as folderController from '../controllers/folderController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createFolderSchema, renameFolderSchema } from '../validators/folder.validator.js';

const router = Router();

router.use(protect);

router.get('/', folderController.getFolders);
router.post('/', validate(createFolderSchema), folderController.createFolder);
router.patch('/:id/rename', validate(renameFolderSchema), folderController.renameFolder);
router.delete('/:id', folderController.deleteFolder);
router.post('/:id/restore', folderController.restoreFolder);

export default router;

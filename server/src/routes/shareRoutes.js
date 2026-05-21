import { Router } from 'express';
import * as shareController from '../controllers/shareController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { validateShareLink } from '../middleware/validateShareLink.js';
import { shareLinkSchema } from '../validators/file.validator.js';

const router = Router();

router.get('/public/:token', validateShareLink('info'), shareController.getShareInfo);
router.post('/public/:token/access', validateShareLink('access'), shareController.accessSharedFile);

router.use(protect);
router.get('/', shareController.getShareLinks);
router.post('/:fileId', validate(shareLinkSchema), shareController.createShareLink);
router.delete('/:id', shareController.revokeShareLink);

export default router;

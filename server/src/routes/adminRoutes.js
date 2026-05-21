import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/stats', adminController.getSystemStats);
router.get('/users', adminController.getUsers);
router.patch('/users/:id', adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);
router.get('/files', adminController.getAllFiles);
router.delete('/files/:id', adminController.moderateFile);
router.get('/activity', adminController.getActivityLogs);

export default router;

import { Router } from 'express';
import { archiveOldOrdersController, createDemoOldOrdersController } from '../controllers/archiveController.js';

const router = Router();

router.post('/archive-old-orders', archiveOldOrdersController);
router.post('/demo-old-orders', createDemoOldOrdersController);

export default router;

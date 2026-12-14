import { Router } from 'express';
import { authorizeRoles } from '../middlewares/role.middleware.js';
import { forumAuthMiddleware } from '../middlewares/forum-auth.middleware.js';
import { createReport, getDashboard, listAuditLogs, listReports, reviewReport } from '../controllers/admin.controller.js';

const router = Router();
router.use(forumAuthMiddleware, authorizeRoles('ADMIN'));

router.get('/dashboard', getDashboard);
router.get('/reports', listReports);
router.patch('/reports/:id', reviewReport);
router.get('/audit-logs', listAuditLogs);

export default router;

export const reportRouter = Router();
reportRouter.use(forumAuthMiddleware);
reportRouter.post('/', createReport);

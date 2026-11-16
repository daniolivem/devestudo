import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/role.middleware.js';
import { 
    getAllUsers, 
    getUserById, 
    updateUserBlockStatus, 
    deleteUserById 
} from '../controllers/admin.controller.js';

const router = Router();

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Lista todos os usuarios
 *     tags: [Usuarios]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Lista de usuarios
 *       401:
 *         description: Token ausente ou invalido
 *       403:
 *         description: Apenas administradores podem acessar
 */
router.get('/users', authMiddleware, authorizeRoles('ADMIN'), getAllUsers);

router.get('/users/:id', authMiddleware, authorizeRoles('ADMIN'), getUserById);

router.patch('/users/:id/isBlocked', authMiddleware, authorizeRoles('ADMIN'), updateUserBlockStatus);

router.delete('/users/:id', authMiddleware, authorizeRoles('ADMIN'), deleteUserById);


export default router;
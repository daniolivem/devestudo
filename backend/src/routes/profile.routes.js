import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { getProfile, getPublicProfile, updateProfile, changePassword } from '../controllers/user.controller.js';

const router = Router();

/**
 * @swagger
 * /api/profile:
 *   get:
 *     summary: Consulta o perfil do usuario autenticado
 *     tags: [Perfil]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Perfil do usuario
 */
router.get('/', authMiddleware, getProfile);

/**
 * @swagger
 * /api/profile/public/{username}:
 *   get:
 *     summary: Consulta o perfil público de um usuário
 *     tags: [Perfil]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         schema:
 *           type: string
 *           maxLength: 30
 *     responses:
 *       200: { description: Perfil público }
 *       404: { description: Usuário não encontrado }
 */
router.get('/public/:username', authMiddleware, getPublicProfile);

/**
 * @swagger
 * /api/profile:
 *   put:
 *     summary: Atualiza o perfil do usuario autenticado
 *     tags: [Perfil]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProfileUpdate'
 *     responses:
 *       200:
 *         description: Perfil atualizado
 */
router.put('/', authMiddleware, updateProfile);

/**
 * @swagger
 * /api/profile/password:
 *   put:
 *     summary: Altera a senha do usuario autenticado
 *     tags: [Perfil]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ChangePassword'
 *     responses:
 *       200:
 *         description: Senha alterada
 */
router.put('/password', authMiddleware, changePassword);

export default router;
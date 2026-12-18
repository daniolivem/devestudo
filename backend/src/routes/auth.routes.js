import { Router } from 'express';
import { login, logout, register, getCurrentSession } from '../controllers/auth.controller.js';
import { forumAuthMiddleware } from '../middlewares/forum-auth.middleware.js';

const router = Router();

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Realiza login
 *     tags: [Autenticacao]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 format: password
 *     responses:
 *       200:
 *         description: Login realizado com sucesso
 *       401:
 *         description: Credenciais invalidas
 */
router.post('/login', login);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Encerra a sessão atual e invalida o token
 *     tags: [Autenticacao]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sessao encerrada
 *       401:
 *         description: Token ausente, invalido ou substituido
 */
router.post('/logout', forumAuthMiddleware, logout);

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Cadastra um usuario
 *     tags: [Autenticacao]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password, confirmPassword]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Maria da Silva
 *               email:
 *                 type: string
 *                 format: email
 *                 example: maria@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 example: Senha123
 *               confirmPassword:
 *                 type: string
 *                 format: password
 *                 example: Senha123
 *               role:
 *                 type: string
 *                 enum: [STUDENT, MENTOR]
 *                 default: STUDENT
 *     responses:
 *       201:
 *         description: Usuario cadastrado
 *       400:
 *         description: Dados invalidos
 */
router.post('/register', register);

router.get('/me', forumAuthMiddleware, getCurrentSession);

export default router;

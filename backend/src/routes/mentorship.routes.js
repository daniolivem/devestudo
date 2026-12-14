import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { authorizeRoles } from '../middlewares/role.middleware.js';
import {
    createMentorshipRequest,
    evaluateMentorship,
    getMentorships,
    updateMentorshipStatus,
    getMentorshipMessages,
    createMentorshipMessage,
} from '../controllers/mentorship.controller.js';

const router = Router();

/**
 * @swagger
 * /api/mentorships:
 *   get:
 *     summary: Lista as mentorias
 *     tags: [Mentorias]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Lista de mentorias
 */
router.get('/', authMiddleware, getMentorships);

/**
 * @swagger
 * /api/mentorships:
 *   post:
 *     summary: Solicita uma mentoria
 *     tags: [Mentorias]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MentorshipRequest'
 *     responses:
 *       201:
 *         description: Mentoria solicitada
 */
router.post('/', authMiddleware, authorizeRoles('STUDENT'), createMentorshipRequest);

/**
 * @swagger
 * /api/mentorships/{id}/status:
 *   patch:
 *     summary: Atualiza o status de uma mentoria
 *     tags: [Mentorias]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MentorshipStatus'
 *     responses:
 *       200:
 *         description: Status atualizado
 *       403:
 *         description: Apenas o mentor pode aprovar a mentoria
 */
router.patch('/:id/status', authMiddleware, updateMentorshipStatus);

/**
 * @swagger
 * /api/mentorships/{id}/messages:
 *   get:
 *     summary: Lista as mensagens trocadas na mentoria
 *     tags: [Mentorias]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Mensagens da mentoria
 *       403:
 *         description: Apenas participantes podem acessar
 *       404:
 *         description: Mentoria nao encontrada
 */
router.get('/:id/messages', authMiddleware, getMentorshipMessages);

/**
 * @swagger
 * /api/mentorships/{id}/messages:
 *   post:
 *     summary: Envia uma mensagem para o outro participante da mentoria
 *     tags: [Mentorias]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [content]
 *             properties:
 *               content:
 *                 type: string
 *                 maxLength: 1000
 *     responses:
 *       201:
 *         description: Mensagem enviada
 *       409:
 *         description: Mensagens bloqueadas para o status atual
 */
router.post('/:id/messages', authMiddleware, createMentorshipMessage);

/**
 * @swagger
 * /api/mentorships/{id}/avaliar:
 *   post:
 *     summary: Avalia uma mentoria pelo id da URL
 *     tags: [Mentorias]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MentorshipRating'
 *     responses:
 *       200:
 *         description: Mentoria avaliada
 */
router.post('/:id/avaliar', authMiddleware, evaluateMentorship);

export default router;

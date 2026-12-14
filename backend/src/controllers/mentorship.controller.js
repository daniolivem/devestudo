import {
    createMentorshipRequestService,
    evaluateMentorshipFromBodyService,
    evaluateMentorshipService,
    listMentorshipsService,
    updateMentorshipStatusService,
    listMentorshipMessagesService,
    sendMentorshipMessageService,
} from '../services/mentorship.service.js';

export async function getMentorships(req, res, next) {
    try {
        const mentorships = await listMentorshipsService(req.user.id);
        return res.status(200).json(mentorships);
    } catch (error) {
        return next(error);
    }
}

export async function createMentorshipRequest(req, res, next) {
    try {
        const mentorship = await createMentorshipRequestService(
            req.user.id,
            req.body.mentorId,
            req.body.message,
            req.body.email
        );

        return res.status(201).json({
            success: true,
            message: 'Solicitação de mentoria criada com sucesso',
            mentorship,
        });
    } catch (error) {
        return next(error);
    }
}

export async function updateMentorshipStatus(req, res, next) {
    try {
        const mentorship = await updateMentorshipStatusService(
            req.user.id,
            req.params.id,
            req.body.status
        );

        return res.status(200).json({
            success: true,
            message: 'Status da mentoria atualizado com sucesso',
            mentorship,
        });
    } catch (error) {
        return next(error);
    }
}

export async function evaluateMentorship(req, res, next) {
    try {
        const mentorship = await evaluateMentorshipService(
            req.user.id,
            req.params.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: 'Mentoria avaliada com sucesso',
            mentorship,
        });
    } catch (error) {
        return next(error);
    }
}

// Compatibilidade com o checklist da Sprint 4: POST /api/mentorias/avaliar
export async function evaluateMentorshipFromBody(req, res, next) {
    try {
        const mentorship = await evaluateMentorshipFromBodyService(
            req.user.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: 'Mentoria avaliada com sucesso',
            mentorship,
        });
    } catch (error) {
        return next(error);
    }
}

export async function getMentorshipMessages(req, res, next) {
    try {
        const result = await listMentorshipMessagesService(
            req.user.id,
            req.params.id
        );
        return res.status(200).json(result);
    } catch (error) {
        return next(error);
    }
}

export async function createMentorshipMessage(req, res, next) {
    try {
        const message = await sendMentorshipMessageService(
            req.user.id,
            req.params.id,
            req.body.content
        );

        return res.status(201).json({
            success: true,
            message: 'Mensagem enviada com sucesso',
            data: message,
        });
    } catch (error) {
        return next(error);
    }
}


import {
    createMentorshipRequest,
    findExistingMentorship,
    findMentorshipById,
    findMentorshipsForUser,
    completeMentorship,
    evaluateCompletedMentorship,
    updateMentorshipStatus,
} from '../repositories/mentorship.repository.js';
import {
    createMentorshipMessage,
    findMessagesByMentorship,
} from '../repositories/mentorship-message.repository.js';
import { findUserById } from '../repositories/group.repository.js';
import { validateMentorshipRating, validateMentorshipRequest } from './feature-checks.service.js';

const fail = (message, statusCode) => Object.assign(new Error(message), { statusCode });
const ACTIVE_MENTORSHIP_STATUSES = ['REQUESTED', 'APPROVED'];

export async function listMentorshipsService(userId) {
    const user = await findUserById(userId);

    if (!user) {
        throw fail('Usuário não encontrado', 404);
    }

    return findMentorshipsForUser(userId);
}

export async function createMentorshipRequestService(studentId, mentorId, message, email) {
    if (!studentId || !mentorId) {
        throw fail('Aluno e mentor são obrigatórios', 400);
    }

    const normalizedRequest = validateMentorshipRequest({ message, email });

    const student = await findUserById(studentId);
    const mentor = await findUserById(mentorId);

    if (!student) {
        throw fail('Estudante não encontrado', 404);
    }

    if (!mentor) {
        throw fail('Mentor não encontrado', 404);
    }

    if (student.role !== 'STUDENT') {
        throw fail('Apenas estudantes podem solicitar mentoria', 403);
    }

    if (mentor.role !== 'MENTOR') {
        throw fail('O usuário informado não é um mentor', 400);
    }

    const existing = await findExistingMentorship(mentorId, studentId);

    if (existing && ACTIVE_MENTORSHIP_STATUSES.includes(existing.status)) {
        throw fail('Já existe uma solicitação de mentoria ativa para esse mentor', 409);
    }

    return createMentorshipRequest({
        mentorId,
        studentId,
        message: normalizedRequest.message,
        email: normalizedRequest.email,
        status: 'REQUESTED',
    });
}

export async function updateMentorshipStatusService(userId, mentorshipId, status) {
    const mentorship = await findMentorshipById(mentorshipId);

    if (!mentorship) {
        throw fail('Solicitação de mentoria não encontrada', 404);
    }

    if (mentorship.mentorId !== userId && mentorship.studentId !== userId) {
        throw fail('Apenas usuários envolvidos na mentoria podem alterar o status', 403);
    }

    if (!['APPROVED', 'CANCELLED', 'COMPLETED'].includes(status)) {
        throw fail('Status inválido para a mentoria', 400);
    }

    if (['APPROVED', 'COMPLETED'].includes(status) && mentorship.mentorId !== userId) {
        throw fail('Apenas o mentor pode aprovar ou concluir a mentoria', 403);
    }

    const allowedTransitions = {
        REQUESTED: ['APPROVED', 'CANCELLED'],
        APPROVED: ['CANCELLED', 'COMPLETED'],
        COMPLETED: [],
        CANCELLED: [],
    };

    if (!allowedTransitions[mentorship.status]?.includes(status)) {
        throw fail('Esta mentoria não pode ser alterada a partir do status atual', 409);
    }

    if (status === 'COMPLETED') {
        const completed = await completeMentorship(mentorshipId);
        if (!completed) {
            throw fail('A mentoria foi atualizada por outra ação. Atualize a página e tente novamente.', 409);
        }
        return completed;
    }

    const updated = await updateMentorshipStatus(mentorshipId, status, mentorship.status);
    if (!updated) {
        throw fail('A mentoria foi atualizada por outra ação. Atualize a página e tente novamente.', 409);
    }

    return updated;
}

export async function evaluateMentorshipService(userId, mentorshipId, payload = {}) {
    const mentorship = await findMentorshipById(mentorshipId);

    if (!mentorship) {
        throw fail('Solicitação de mentoria não encontrada', 404);
    }

    if (mentorship.studentId !== userId) {
        throw fail('Apenas o aluno pode avaliar esta mentoria', 403);
    }

    if (mentorship.status !== 'COMPLETED') {
        throw fail('A mentoria só pode ser avaliada após a conclusão pelo mentor', 400);
    }

    if (Number.isInteger(mentorship.rating)) {
        throw fail('Esta mentoria já foi avaliada', 409);
    }

    const { rating, comment } = payload;
    validateMentorshipRating({ rating, comment });

    const evaluated = await evaluateCompletedMentorship(mentorshipId, {
        rating,
        comment,
    });

    if (!evaluated) {
        throw fail('Esta mentoria já foi avaliada', 409);
    }

    return evaluated;
}

export async function evaluateMentorshipFromBodyService(userId, payload = {}) {
    const mentorshipId = payload.mentorshipId || payload.mentoriaId || payload.id;

    if (mentorshipId) {
        return evaluateMentorshipService(userId, mentorshipId, payload);
    }

    if (!payload.mentorId) {
        throw fail('Informe o id da mentoria ou o id do mentor', 400);
    }

    const mentorships = await findMentorshipsForUser(userId);
    const evaluable = mentorships.find(
        (mentorship) =>
            mentorship.studentId === userId &&
            mentorship.mentorId === payload.mentorId &&
            mentorship.status === 'COMPLETED' &&
            !Number.isInteger(mentorship.rating)
    );

    if (!evaluable) {
        throw fail('Mentoria elegível para avaliação não encontrada', 404);
    }

    return evaluateMentorshipService(userId, evaluable.id, payload);
}

export async function listMentorshipMessagesService(userId, mentorshipId) {
    const mentorship = await findMentorshipForParticipant(userId, mentorshipId);

    if (!mentorship) {
        throw fail('Solicitação de mentoria não encontrada', 404);
    }

    const deleted = mentorship.status === 'COMPLETED';

    if (deleted) {
        return {
            mentorshipId,
            messages: [],
            locked: true,
            deleted: true,
        };
    }

    const readerRole = mentorship.mentorId === userId ? 'mentor' : 'student';
    const messages = await findMessagesByMentorship(mentorshipId, readerRole);

    return {
        mentorshipId,
        messages,
        locked: mentorship.status !== 'APPROVED',
        deleted: false,
    };
}

export async function sendMentorshipMessageService(userId, mentorshipId, content) {
    const mentorship = await findMentorshipForParticipant(userId, mentorshipId);

    if (mentorship.status !== 'APPROVED') {
        const message = ['COMPLETED', 'CANCELLED'].includes(mentorship.status)
            ? 'As mensagens desta mentoria estão bloqueadas.'
            : 'As mensagens ficam disponíveis após a aprovação do mentor.';

        throw fail(message, 409);
    }

    if (typeof content !== 'string') {
        throw fail('A mensagem deve ser um texto', 400);
    }

    const normalizedContent = content.trim();

    if (!normalizedContent) {
        throw fail('Informe uma mensagem', 400);
    }

    if (normalizedContent.length > 1000) {
        throw fail(`A mensagem deve ter no máximo 1000 caracteres`, 400);
    }

    const message = await createMentorshipMessage({
        mentorshipId,
        senderId: userId,
        content: normalizedContent,
        recipientRole: mentorship.studentId === userId ? 'mentor' : 'student',
    });

    if (!message) {
        throw fail('As mensagens desta mentoria estão bloqueadas.', 409);
    }

    return message;
}

async function findMentorshipForParticipant(userId, mentorshipId) {
    const mentorship = await findMentorshipById(mentorshipId);

    if (!mentorship) {
        throw fail('Solicitação de mentoria não encontrada', 404);
    }

    if (mentorship.mentorId !== userId && mentorship.studentId !== userId) {
        throw fail('Apenas os participantes podem acessar as mensagens desta mentoria', 403);
    }

    return mentorship;
}

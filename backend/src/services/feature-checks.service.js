export function validateGroupMembershipInput({ userId, groupId, existingMemberships = [] }) {
    if (!userId || !groupId) {
        const error = new Error('Usuário e grupo são obrigatórios');
        error.statusCode = 400;
        throw error;
    }

    const alreadyJoined = existingMemberships.some(
        membership => membership.userId === userId && membership.groupId === groupId
    );

    if (alreadyJoined) {
        const error = new Error('Você já está cadastrado neste grupo');
        error.statusCode = 409;
        throw error;
    }

    return true;
}

export function validateMentorshipRating({ rating, comment }) {
    if (rating === undefined || rating === null) {
        const error = new Error('A nota da mentoria é obrigatória');
        error.statusCode = 400;
        throw error;
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        const error = new Error('A nota deve estar entre 1 a 5');
        error.statusCode = 400;
        throw error;
    }

    if (comment !== undefined && comment !== null && typeof comment !== 'string') {
        const error = new Error('O comentário deve ser texto');
        error.statusCode = 400;
        throw error;
    }

    if (typeof comment === 'string' && comment.trim().length > 255) {
        const error = new Error('O comentário deve ter no máximo 255 caracteres');
        error.statusCode = 400;
        throw error;
    }

    return true;
}

export function validateMentorshipRequest({ message, email }) {
    if (typeof message !== 'string' || message.trim() === '') {
        const error = new Error('A mensagem da mentoria é obrigatória');
        error.statusCode = 400;
        throw error;
    }

    if (message.trim().length > 500) {
        const error = new Error('A mensagem da mentoria deve ter no máximo 500 caracteres');
        error.statusCode = 400;
        throw error;
    }

    if (typeof email !== 'string' || email.trim() === '') {
        const error = new Error('O e-mail para contato é obrigatório');
        error.statusCode = 400;
        throw error;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        const error = new Error('O e-mail para contato deve ser válido');
        error.statusCode = 400;
        throw error;
    }

    return {
        message: message.trim(),
        email: email.trim(),
    };
}

export function validateCategoryName({ name }) {
    if (typeof name !== 'string' || name.trim() === '') {
        const error = new Error('O nome da categoria é obrigatório');
        error.statusCode = 400;
        throw error;
    }

    return name.trim();
}

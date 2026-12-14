import prisma from '../config/database.js';

const senderSelect = {
    id: true,
    name: true,
    username: true,
    role: true,
    photo: true,
};

const mentorshipPeopleInclude = {
    mentor: {
        select: {
            id: true,
            name: true,
            role: true,
        },
    },
    student: {
        select: {
            id: true,
            name: true,
            role: true,
        },
    },
};

export function findMessagesByMentorship(mentorshipId) {
    return prisma.mentorshipMessage.findMany({
        where: {
            mentorshipId,
        },
        orderBy: {
            createdAt: 'asc',
        },
        include: {
            sender: {
                select: senderSelect,
            },
        },
    });
}

export function createMentorshipMessage({ mentorshipId, senderId, content }) {
    return prisma.mentorshipMessage.create({
        data: {
            mentorshipId,
            senderId,
            content,
        },
        include: {
            sender: {
                select: senderSelect,
            },
        },
    });
}

export function deleteMessagesByMentorship(mentorshipId) {
    return prisma.mentorshipMessage.deleteMany({
        where: {
            mentorshipId,
        },
    });
}

/**
 * Conclui e avalia a mentoria na mesma transação, apagando o histórico de
 * mensagens assim que a avaliação é registrada.
 */
export function completeMentorshipWithEvaluation(mentorshipId, { rating, comment }) {
    return prisma.$transaction(async (transaction) => {
        const mentorship = await transaction.mentorship.update({
            where: {
                id: mentorshipId,
            },
            data: {
                rating,
                comment: comment ? comment.trim() : null,
                status: 'COMPLETED',
            },
            include: mentorshipPeopleInclude,
        });

        await transaction.mentorshipMessage.deleteMany({
            where: {
                mentorshipId,
            },
        });

        return mentorship;
    });
}

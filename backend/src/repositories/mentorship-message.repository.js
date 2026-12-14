import prisma from '../config/database.js';

const senderSelect = {
    id: true,
    name: true,
    username: true,
    role: true,
    photo: true,
};

export function findMessagesByMentorship(mentorshipId, readerRole) {
    const unreadField = readerRole === 'mentor' ? 'mentorUnreadCount' : 'studentUnreadCount';

    return prisma.$transaction(async (transaction) => {
        await transaction.mentorship.update({
            where: { id: mentorshipId },
            data: { [unreadField]: 0 },
        });

        return transaction.mentorshipMessage.findMany({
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
    });
}

export function createMentorshipMessage({ mentorshipId, senderId, content, recipientRole }) {
    const unreadField = recipientRole === 'mentor' ? 'mentorUnreadCount' : 'studentUnreadCount';

    return prisma.$transaction(async (transaction) => {
        const updated = await transaction.mentorship.updateMany({
            where: {
                id: mentorshipId,
                status: 'APPROVED',
            },
            data: { [unreadField]: { increment: 1 } },
        });

        if (updated.count === 0) return null;

        return transaction.mentorshipMessage.create({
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
    });
}

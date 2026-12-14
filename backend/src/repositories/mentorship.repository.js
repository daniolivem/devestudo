import prisma from '../config/database.js';

export function findMentorshipById(mentorshipId) {
    return prisma.mentorship.findUnique({
        where: {
            id: mentorshipId,
        },
        include: {
            mentor: {
                select: {
                    id: true,
                    name: true,
                    username: true,
                    role: true,
                    photo: true,
                },
            },
            student: {
                select: {
                    id: true,
                    name: true,
                    username: true,
                    role: true,
                    photo: true,
                },
            },
        },
    });
}

export function findMentorshipsForUser(userId) {
    return prisma.mentorship.findMany({
        where: {
            OR: [
                { mentorId: userId },
                { studentId: userId },
            ],
        },
        include: {
            mentor: {
                select: {
                    id: true,
                    name: true,
                    username: true,
                    email: true,
                    photo: true,
                },
            },
            student: {
                select: {
                    id: true,
                    name: true,
                    username: true,
                    email: true,
                    photo: true,
                },
            },
        },
        orderBy: {
            createdAt: 'desc',
        },
    });
}

export function createMentorshipRequest(data) {
    return prisma.mentorship.create({
        data,
        include: {
            mentor: {
                select: {
                    id: true,
                    name: true,
                    username: true,
                    email: true,
                    photo: true,
                },
            },
            student: {
                select: {
                    id: true,
                    name: true,
                    username: true,
                    email: true,
                    photo: true,
                },
            },
        },
    });
}

export function findExistingMentorship(mentorId, studentId) {
    return prisma.mentorship.findFirst({
        where: {
            mentorId,
            studentId,
        },
        orderBy: {
            createdAt: 'desc',
        },
    });
}

export function updateMentorshipStatus(mentorshipId, status, expectedStatus) {
    return prisma.$transaction(async (transaction) => {
        const statusData = status === 'CANCELLED'
            ? { status, mentorUnreadCount: 0, studentUnreadCount: 0 }
            : { status };
        const updated = await transaction.mentorship.updateMany({
            where: {
                id: mentorshipId,
                status: expectedStatus,
            },
            data: statusData,
        });

        if (updated.count === 0) {
            return null;
        }

        return transaction.mentorship.findUnique({
            where: {
                id: mentorshipId,
            },
            include: {
                mentor: {
                    select: {
                        id: true,
                        name: true,
                        username: true,
                        role: true,
                        photo: true,
                    },
                },
                student: {
                    select: {
                        id: true,
                        name: true,
                        username: true,
                        role: true,
                        photo: true,
                    },
                },
            },
        });
    });
}

export function completeMentorship(mentorshipId) {
    return prisma.$transaction(async (transaction) => {
        const updated = await transaction.mentorship.updateMany({
            where: {
                id: mentorshipId,
                status: 'APPROVED',
            },
            data: {
                status: 'COMPLETED',
                mentorUnreadCount: 0,
                studentUnreadCount: 0,
            },
        });

        if (updated.count === 0) {
            return null;
        }

        await transaction.mentorshipMessage.deleteMany({
            where: {
                mentorshipId,
            },
        });

        return transaction.mentorship.findUnique({
            where: {
                id: mentorshipId,
            },
            include: {
                mentor: {
                    select: { id: true, name: true, username: true, role: true, photo: true },
                },
                student: {
                    select: { id: true, name: true, username: true, role: true, photo: true },
                },
            },
        });
    });
}

export function evaluateCompletedMentorship(mentorshipId, { rating, comment }) {
    return prisma.$transaction(async (transaction) => {
        const updated = await transaction.mentorship.updateMany({
            where: {
                id: mentorshipId,
                status: 'COMPLETED',
                rating: null,
            },
            data: {
                rating,
                comment: comment ? comment.trim() : null,
            },
        });

        if (updated.count === 0) {
            return null;
        }

        return transaction.mentorship.findUnique({
            where: {
                id: mentorshipId,
            },
            include: {
                mentor: {
                    select: { id: true, name: true, username: true, role: true, photo: true },
                },
                student: {
                    select: { id: true, name: true, username: true, role: true, photo: true },
                },
            },
        });
    });
}

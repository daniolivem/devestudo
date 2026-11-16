import prisma from '../config/database.js';


export function findAllUsers() {
    return prisma.user.findMany({
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isBlocked: true,
            createdAt: true,
            updatedAt: true
        },
    });
}

export function findUserById(userId) {
    return prisma.user.findUnique({
        where: {
            id: userId
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isBlocked: true,
            createdAt: true,
            updatedAt: true
        }
    });
}

export function updateUserBlockStatus(userId, isBlocked) {
    return prisma.user.update({
        where: {
            id: userId        
        },
        data: {
            isBlocked
        },
        select: {
            isBlocked: true
        }
    });
}

export async function deleteUserById(userId) {
    try {
        await prisma.user.delete({
            where: {
                id: userId
            }
        });

        return true;
    } catch (error) {
        if (error.code === 'P2025') {
            return false;
        }

        throw error;
    }
}         
import prisma from "../config/database.js";

export function findUserByEmail(email) {
    return prisma.user.findUnique({
        where: {
            email,
        },
        select: {
            id: true,
            name: true,
            email: true,
            password: true,
            role: true,
            isBlocked: true
        }
    });
}

export function findUserByUsername(username) {
    return prisma.user.findUnique({
        where: {
            username,
        },
        select: {
            id: true,
            username: true,
        },
    });
}

export  function createUser(data) {
    return prisma.user.create({
        data,

        select: {
            id: true,
            name: true,
            username: true,
            email: true,
            role: true,       
        },
    });
}

export function findUserAuthStatusById(userId) {
    return prisma.user.findUnique({
        where: {
            id: userId
        },
        select: {
            id: true,
            role: true,
            isBlocked: true,
            sessionVersion: true,
        }
    });
}

export function incrementUserSessionVersion(userId) {
    return prisma.user.update({
        where: { id: userId },
        data: { sessionVersion: { increment: 1 } },
        select: { sessionVersion: true },
    });
}
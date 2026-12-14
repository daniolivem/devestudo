import prisma from "../config/database.js";

export function findUserByEmail(email) {
    return prisma.user.findUnique({
        where: {
            email,
        },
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
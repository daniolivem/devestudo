import prisma from '../config/database.js';

export function findAllUsers() {
    return prisma.user.findMany({
        select: {
            id: true,
            name: true,
            username: true,
            photo: true,
            email: true,
            role: true,
            isBlocked: true,
            createdAt: true,
            updatedAt: true
        },
    });
}

export async function searchUsers({ search, role, status, sort, order, skip, take } = {}) {
    const where = {};
    if (search) {
        where.OR = [
            { name: { contains: search, mode: 'insensitive' } },
            { username: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
        ];
    }
    if (role) where.role = role;
    if (status === 'blocked') where.isBlocked = true;
    if (status === 'active') where.isBlocked = false;
    const orderBy = { [sort]: order };
    const [items, total] = await Promise.all([
        prisma.user.findMany({
            where,
            orderBy: [orderBy, { id: 'asc' }],
            skip,
            take,
            select: {
                id: true,
                name: true,
                username: true,
                photo: true,
                email: true,
                role: true,
                isBlocked: true,
                createdAt: true,
                updatedAt: true,
            },
        }),
        prisma.user.count({ where }),
    ]);
    return { items, total };
}

export function updateUserProfile(userId, profileData) {
        return prisma.user.update({
            where: {
                id: userId              
            },
            data: profileData,
            select: {
                id: true,
                name: true,
                username: true,
                email: true,
                role: true,
                photo: true,
                bio: true,
                socialNetwork: true,
                linkedinUrl: true,
                knowledgeLevel: true,
                interests: true,
                availability: true,
                mentorTechnologies: true,
                calendlyUrl: true,
                contactMethod: true,
                updatedAt: true
            }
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
            username: true,
            email: true,
            role: true,
            photo: true,
            bio: true,
            socialNetwork: true,
            linkedinUrl: true,
            knowledgeLevel: true,
            interests: true,
            availability: true,
            mentorTechnologies: true,
            calendlyUrl: true,
            contactMethod: true,
            createdAt: true,
            updatedAt: true
        }
    });
}

export function findUserAdminContextById(userId) {
    return prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true, isBlocked: true },
    });
}

export function findPublicProfileByUsername(username) {
    return prisma.user.findUnique({
        where: {
            username,
        },
        select: {
            name: true,
            username: true,
            role: true,
            photo: true,
            bio: true,
            socialNetwork: true,
            linkedinUrl: true,
            knowledgeLevel: true,
            interests: true,
            availability: true,
            mentorTechnologies: true,
            calendlyUrl: true,
            contactMethod: true,
            mentorSessions: {
                where: {
                    status: 'COMPLETED',
                },
                select: {
                    rating: true,
                },
            },
        },
    });
}

export function findUserPasswordById(userId) {
    return prisma.user.findUnique({
        where: {
            id: userId
        },
        select: {
            id: true,
            password: true
        }
    });
}

export function createUserByAdmin(data) {
    return prisma.user.create({
        data,
        select: {
            id: true,
            name: true,
            username: true,
            email: true,
            role: true,
            isBlocked: true,
            createdAt: true,
            updatedAt: true,
        },
    });
}

export function updateUserByAdmin(userId, data) {
    return prisma.user.update({
        where: {
            id: userId,
        },
        data,
        select: {
            id: true,
            name: true,
            username: true,
            email: true,
            role: true,
            isBlocked: true,
            createdAt: true,
            updatedAt: true,
        },
    });
}

export function deleteUserByAdmin(userId) {
    return prisma.user.delete({
        where: {
            id: userId,
        },
        select: {
            id: true,
            name: true,
            email: true,
        },
    });
}

export function updatePassword(userId, passwordHash) {
    return prisma.user.update({
        where: {
            id: userId
        },
        data: {
            password: passwordHash
        },
        select: {
            id: true
        }
    });
}
import prisma from '../config/database.js';

export function findAllMentors(technology) {
    return prisma.user.findMany({
        where: {
            role: 'MENTOR',
            isBlocked: false,
            ...(technology && {
                mentorTechnologies: {
                    has: technology,
                },
            }),
        },
        select: {
            id: true,
            name: true,
            username: true,
            email: true,
            role: true,
            photo: true,
            socialNetwork: true,
            linkedinUrl: true,
            knowledgeLevel: true,
            availability: true,
            mentorTechnologies: true,
            calendlyUrl: true,
            contactMethod: true,
            mentorSessions: {
                select: {
                    status: true,
                    rating: true,
                },
            },
        },
        orderBy: {
            name: 'asc',
        },
    });
}

export function updateMentorProfile(mentorId, mentorProfileData) {
    return prisma.user.update({
        where: {
            id: mentorId
        },
        data: mentorProfileData,
        select: {
            id: true,
            name: true,
            role: true,
            mentorTechnologies: true,
            calendlyUrl: true,
            contactMethod: true,
            availability: true,
            knowledgeLevel: true,
            photo: true,
            socialNetwork: true,
            linkedinUrl: true,
            contactMethod: true,
            updatedAt: true
        }     
    });
}
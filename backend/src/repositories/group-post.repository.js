import prisma from '../config/database.js';

const publicAuthor = {
    select: {
        id: true,
        name: true,
        username: true,
        photo: true,
        role: true,
    },
};

export function findGroupPosts(groupId) {
    return prisma.groupPost.findMany({
        where: { groupId },
        include: {
            author: publicAuthor,
            replies: {
                include: {
                    author: publicAuthor,
                },
                orderBy: { createdAt: 'asc' },
            },
        },
        orderBy: { createdAt: 'desc' },
    });
}

export function createGroupPost({ groupId, authorId, title, content, type }) {
    return prisma.groupPost.create({
        data: { groupId, authorId, title, content, type },
        include: { author: publicAuthor },
    });
}

export function findGroupPostById(postId) {
    return prisma.groupPost.findUnique({
        where: { id: postId },
        select: {
            id: true,
            groupId: true,
            authorId: true,
            type: true,
        },
    });
}

export function createGroupPostReply({ postId, authorId, content }) {
    return prisma.groupPostReply.create({
        data: { postId, authorId, content },
        include: { author: publicAuthor },
    });
}

export function findGroupPostReplyById(replyId) {
    return prisma.groupPostReply.findUnique({
        where: { id: replyId },
        select: {
            id: true,
            authorId: true,
            post: {
                select: {
                    id: true,
                    groupId: true,
                },
            },
        },
    });
}

export function deleteGroupPost(postId) {
    return prisma.groupPost.delete({ where: { id: postId } });
}

export function deleteGroupPostReply(replyId) {
    return prisma.groupPostReply.delete({ where: { id: replyId } });
}

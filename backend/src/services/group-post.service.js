import { findGroupById } from '../repositories/group.repository.js';
import {
    createGroupPost,
    createGroupPostReply,
    deleteGroupPost,
    deleteGroupPostReply,
    findGroupPostById,
    findGroupPostReplyById,
    findGroupPosts,
} from '../repositories/group-post.repository.js';

const VALID_POST_TYPES = ['ANNOUNCEMENT', 'DISCUSSION'];
const MAX_CONTENT_LENGTH = 2000;
const fail = (message, statusCode) => Object.assign(new Error(message), { statusCode });

async function getGroupAccess(userId, role, groupId) {
    const group = await findGroupById(groupId);

    if (!group) {
        throw fail('Grupo não encontrado', 404);
    }

    const isManager = role === 'ADMIN'
        || (role === 'MENTOR' && group.creatorId === userId);
    const isApprovedMember = group.members.some(
        (member) => member.userId === userId && member.status === 'APPROVED'
    );

    if (!isManager && !isApprovedMember) {
        throw fail('Apenas membros aprovados podem acessar a sala de estudo', 403);
    }

    return { group, isManager };
}

function requiredText(value, field, maxLength) {
    if (typeof value !== 'string' || !value.trim()) {
        throw fail(`${field} é obrigatório`, 400);
    }

    const normalized = value.trim();
    if (normalized.length > maxLength) {
        throw fail(`${field} deve ter no máximo ${maxLength} caracteres`, 400);
    }

    return normalized;
}

function assertGroupIsActive(group) {
    if (group.status === 'CLOSED') {
        throw fail('Este grupo está encerrado e não aceita novas mensagens', 400);
    }
}

function validatePayload(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw fail('Dados inválidos', 400);
    }

    return payload;
}

export async function listGroupPostsService(userId, role, groupId) {
    await getGroupAccess(userId, role, groupId);
    return findGroupPosts(groupId);
}

export async function createGroupPostService(userId, role, groupId, payload = {}) {
    const data = validatePayload(payload);
    const { group, isManager } = await getGroupAccess(userId, role, groupId);
    assertGroupIsActive(group);

    const type = data.type ?? 'DISCUSSION';
    if (!VALID_POST_TYPES.includes(type)) {
        throw fail('Tipo de publicação inválido', 400);
    }
    if (type === 'ANNOUNCEMENT' && !isManager) {
        throw fail('Apenas o mentor do grupo pode publicar avisos', 403);
    }

    return createGroupPost({
        groupId,
        authorId: userId,
        title: requiredText(data.title, 'O título', 100),
        content: requiredText(data.content, 'O conteúdo', MAX_CONTENT_LENGTH),
        type,
    });
}

export async function createGroupPostReplyService(userId, role, groupId, postId, payload = {}) {
    const data = validatePayload(payload);
    const { group } = await getGroupAccess(userId, role, groupId);
    assertGroupIsActive(group);

    const post = await findGroupPostById(postId);
    if (!post || post.groupId !== groupId) {
        throw fail('Publicação não encontrada neste grupo', 404);
    }

    return createGroupPostReply({
        postId,
        authorId: userId,
        content: requiredText(data.content, 'A resposta', MAX_CONTENT_LENGTH),
    });
}

export async function deleteGroupPostService(userId, role, groupId, postId) {
    const post = await findGroupPostById(postId);
    if (!post || post.groupId !== groupId) {
        throw fail('Publicação não encontrada neste grupo', 404);
    }

    const { isManager } = await getGroupAccess(userId, role, groupId);
    if (!isManager && post.authorId !== userId) {
        throw fail('Você só pode excluir suas próprias publicações', 403);
    }

    await deleteGroupPost(postId);
    return { message: 'Publicação removida com sucesso' };
}

export async function deleteGroupPostReplyService(userId, role, groupId, postId, replyId) {
    const reply = await findGroupPostReplyById(replyId);
    if (!reply || reply.post.groupId !== groupId || reply.post.id !== postId) {
        throw fail('Resposta não encontrada neste grupo', 404);
    }

    const { isManager } = await getGroupAccess(userId, role, groupId);
    if (!isManager && reply.authorId !== userId) {
        throw fail('Você só pode excluir suas próprias respostas', 403);
    }

    await deleteGroupPostReply(replyId);
    return { message: 'Resposta removida com sucesso' };
}

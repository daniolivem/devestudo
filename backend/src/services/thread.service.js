import * as threads from '../repositories/thread.repository.js';
import * as replies from '../repositories/reply.repository.js';
import * as votes from '../repositories/vote.repository.js';
import { recordAdminAction } from './admin.service.js';

const MAX_TITLE_LENGTH = 100;
const MAX_CONTENT_LENGTH = 2000;
const DEFAULT_PAGE_SIZE = 20;

const fail = (message, statusCode) => Object.assign(new Error(message), { statusCode });
const pageParams = (query) => ({
    page: Math.max(1, Number.parseInt(query.page, 10) || 1),
    limit: Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || DEFAULT_PAGE_SIZE)),
});
const orderByFor = (query) => {
    const sort = String(query.sort || query.orderBy || 'recent').toLowerCase();
    if (sort === 'oldest') return [{ createdAt: 'asc' }];
    if (sort === 'votes') return [{ votes: { _count: 'desc' } }, { createdAt: 'desc' }];
    if (sort === 'replies') return [{ replies: { _count: 'desc' } }, { createdAt: 'desc' }];
    return [{ updatedAt: 'desc' }, { createdAt: 'desc' }];
};

function formatReply(reply) {
    return {
        id: reply.id,
        content: reply.content,
        userId: reply.userId,
        threadId: reply.threadId,
        author: reply.user,
        createdAt: reply.createdAt,
        updatedAt: reply.updatedAt,
        votes: reply._count?.replyVotes || 0,
        hasVoted: Boolean(reply.replyVotes?.length),
    };
}

function formatThread(thread, userId) {
    const latestReply = thread.replies?.at(-1)?.createdAt;
    return {
        id: thread.id,
        title: thread.title,
        content: thread.content,
        resolved: thread.resolved,
        userId: thread.userId,
        author: thread.user,
        tags: thread.threadCategories?.map(({ category }) => category.name) || [],
        createdAt: thread.createdAt,
        updatedAt: thread.updatedAt,
        lastInteractionAt: latestReply || thread.updatedAt,
        repliesCount: thread._count?.replies || 0,
        votes: thread._count?.votes || 0,
        hasVoted: Boolean(thread.votes?.length),
        createdByCurrentMentor: thread.user?.role === 'MENTOR' && thread.user.id === userId,
    };
}

function normalizeTags(tags = []) {
    if (!Array.isArray(tags)) throw fail('As tecnologias devem ser enviadas em uma lista', 400);
    const names = [...new Set(tags.map((tag) => String(tag).trim()).filter(Boolean))];
    if (names.length > 3) throw fail('Informe no máximo 3 tecnologias', 400);
    if (names.some((name) => name.length > 100)) throw fail('Cada tecnologia deve ter no máximo 100 caracteres', 400);
    return names.map((name) => ({
        category: {
            connectOrCreate: { where: { name }, create: { name } },
        },
    }));
}

export function validateThreadInput(data, { partial = false } = {}) {
    const result = {};
    if (!partial || data.title !== undefined) {
        if (typeof data.title !== 'string' || !data.title.trim()) throw fail('Título é obrigatório', 400);
        if (data.title.trim().length > MAX_TITLE_LENGTH) throw fail(`Título deve ter no máximo ${MAX_TITLE_LENGTH} caracteres`, 400);
        result.title = data.title.trim();
    }
    if (!partial || data.content !== undefined) {
        if (typeof data.content !== 'string' || !data.content.trim()) throw fail('Conteúdo é obrigatório', 400);
        if (data.content.trim().length > MAX_CONTENT_LENGTH) throw fail(`Conteúdo deve ter no máximo ${MAX_CONTENT_LENGTH} caracteres`, 400);
        result.content = data.content.trim();
    }
    if (!partial || data.tags !== undefined) result.threadCategories = { ...(partial ? { deleteMany: {} } : {}), create: normalizeTags(data.tags) };
    if (partial && data.resolved !== undefined) {
        if (typeof data.resolved !== 'boolean') throw fail('O status de resolução deve ser booleano', 400);
        result.resolved = data.resolved;
    }
    return result;
}

export async function listThreads(query, userId) {
    const { page, limit } = pageParams(query);
    const where = {};
    if (query.resolved !== undefined) {
        if (!['true', 'false'].includes(String(query.resolved))) {
            throw fail('O filtro de resolução deve ser true ou false', 400);
        }
        where.resolved = String(query.resolved) === 'true';
    }
    if (query.activity) {
        const activity = String(query.activity);
        const days = activity === '7d' ? 7 : activity === '30d' ? 30 : null;
        if (!days) throw fail('Filtro de atividade inválido', 400);
        where.updatedAt = { gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) };
    }
    const search = String(query.search || query.q || '').trim();
    if (search) {
        where.OR = [
            { title: { contains: search, mode: 'insensitive' } },
            { content: { contains: search, mode: 'insensitive' } },
        ];
    }
    if (query.tag) {
        where.threadCategories = { some: { category: { name: { equals: String(query.tag).trim(), mode: 'insensitive' } } } };
    }
    const [rows, total] = await Promise.all([
        threads.findThreads({ where, orderBy: orderByFor(query), skip: (page - 1) * limit, take: limit, userId }),
        threads.countThreads(where),
    ]);
    return { items: rows.map((thread) => formatThread(thread, userId)), total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getThread(id, userId) {
    const thread = await threads.findThreadById(id, userId);
    if (!thread) throw fail('Tópico não encontrado', 404);
    return formatThread(thread, userId);
}

export async function listReplies(threadId, query, userId) {
    if (!await threads.findThreadId(threadId)) throw fail('Tópico não encontrado', 404);
    const { page, limit } = pageParams(query);
    const [rows, total] = await Promise.all([
        replies.findReplies({ threadId, userId, skip: (page - 1) * limit, take: limit }),
        replies.countReplies(threadId),
    ]);
    return { items: rows.map(formatReply), total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function createThread(data, userId) {
    const thread = await threads.createThread({ ...validateThreadInput(data), userId });
    return formatThread(thread, userId);
}

async function assertOwnerOrAdmin(id, user, repository) {
    const record = await repository(id);
    if (!record) throw fail('Conteúdo não encontrado', 404);
    if (record.userId !== user.id && user.role !== 'ADMIN') throw fail('Acesso negado', 403);
    return record;
}

export async function updateThread(id, data, user) {
    await assertOwnerOrAdmin(id, user, threads.findThreadOwner);
    const updated = await threads.updateThread(id, validateThreadInput(data, { partial: true }));
    if (user.role === 'ADMIN') {
        await recordAdminAction(user.id, 'ADMIN_THREAD_UPDATED', 'THREAD', id, { fields: Object.keys(data) });
    }
    return formatThread(updated, user.id);
}

export async function deleteThread(id, user) {
    await assertOwnerOrAdmin(id, user, threads.findThreadOwner);
    await threads.deleteThread(id);
    if (user.role === 'ADMIN') {
        await recordAdminAction(user.id, 'ADMIN_THREAD_DELETED', 'THREAD', id);
    }
    return { message: 'Tópico removido com sucesso' };
}

export async function createReply(threadId, data, userId) {
    if (typeof data.content !== 'string' || !data.content.trim()) throw fail('O conteúdo da resposta é obrigatório', 400);
    if (!await threads.findThreadId(threadId)) throw fail('Tópico não encontrado', 404);
    const reply = await replies.createReply({ threadId, userId, content: data.content.trim() });
    await threads.touchThread(threadId);
    return formatReply(reply);
}

export async function deleteReply(id, user) {
    const reply = await assertOwnerOrAdmin(id, user, replies.findReplyOwner);
    await replies.deleteReply(id);
    await threads.touchThread(reply.threadId);
    if (user.role === 'ADMIN') {
        await recordAdminAction(user.id, 'ADMIN_REPLY_DELETED', 'REPLY', id, { threadId: reply.threadId });
    }
    return { message: 'Resposta removida com sucesso' };
}

export async function vote(type, id, userId) {
    let total;

    if (type === 'thread') {
        const thread = await threads.findThreadOwner(id);
        if (!thread) throw fail('Tópico não encontrado', 404);
        if (thread.userId === userId) throw fail('Você não pode votar no próprio tópico', 403);
        await votes.addThreadVote(id, userId);
        total = await votes.countThreadVotes(id);
    } else {
        if (!await replies.findReplyId(id)) throw fail('Resposta não encontrada', 404);
        await votes.addReplyVote(id, userId);
        total = await votes.countReplyVotes(id);
    }

    return { message: 'Voto registrado com sucesso', votes: total };
}

export async function unvote(type, id, userId) {
    let total;

    if (type === 'thread') {
        if (!await threads.findThreadId(id)) throw fail('Tópico não encontrado', 404);
        await votes.removeThreadVote(id, userId);
        total = await votes.countThreadVotes(id);
    } else {
        if (!await replies.findReplyId(id)) throw fail('Resposta não encontrada', 404);
        await votes.removeReplyVote(id, userId);
        total = await votes.countReplyVotes(id);
    }

    return { message: 'Voto removido com sucesso', votes: total };
}

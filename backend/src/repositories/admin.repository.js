import prisma from '../config/database.js';

const publicUser = { id: true, name: true, username: true, photo: true, role: true };

export async function getAdminDashboardMetrics() {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [
        totalUsers,
        blockedUsers,
        mentors,
        activeGroups,
        openThreads,
        pendingGroupRequests,
        openReports,
        newUsers,
        newGroups,
        newThreads,
    ] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { isBlocked: true } }),
        prisma.user.count({ where: { role: 'MENTOR' } }),
        prisma.group.count({ where: { status: 'ACTIVE' } }),
        prisma.thread.count({ where: { resolved: false } }),
        prisma.groupMember.count({
            where: { status: 'PENDING', group: { is: { status: 'ACTIVE' } } },
        }),
        prisma.report.count({ where: { status: 'OPEN' } }),
        prisma.user.count({ where: { createdAt: { gte: since } } }),
        prisma.group.count({ where: { createdAt: { gte: since } } }),
        prisma.thread.count({ where: { createdAt: { gte: since } } }),
    ]);

    return {
        totalUsers,
        blockedUsers,
        mentors,
        activeGroups,
        openThreads,
        pendingGroupRequests,
        openReports,
        activityLast7Days: { newUsers, newGroups, newThreads },
    };
}

export async function findReportTarget(type, id) {
    if (type === 'THREAD') {
        return prisma.thread.findUnique({ where: { id }, select: { id: true, title: true, userId: true } });
    }
    if (type === 'REPLY') {
        return prisma.reply.findUnique({
            where: { id },
            select: { id: true, content: true, userId: true, thread: { select: { id: true, title: true } } },
        });
    }
    if (type === 'GROUP') {
        return prisma.group.findUnique({ where: { id }, select: { id: true, name: true, creatorId: true } });
    }
    if (type === 'PROFILE') {
        return prisma.user.findFirst({
            where: { OR: [{ id }, { username: id }] },
            select: { id: true, name: true, username: true, role: true, isBlocked: true },
        });
    }
    return null;
}

export function createReport(data) {
    return prisma.report.create({ data });
}

export function findReports({ status, skip, take }) {
    return prisma.report.findMany({
        where: status ? { status } : undefined,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: {
            reporter: { select: publicUser },
            reviewer: { select: publicUser },
        },
    });
}

export function countReports(status) {
    return prisma.report.count({ where: status ? { status } : undefined });
}

export function findReportById(id) {
    return prisma.report.findUnique({
        where: { id },
        include: {
            reporter: { select: publicUser },
            reviewer: { select: publicUser },
        },
    });
}

export function updateReport(id, data) {
    return prisma.report.update({
        where: { id },
        data,
        include: {
            reporter: { select: publicUser },
            reviewer: { select: publicUser },
        },
    });
}

export function listAuditLogs({ skip, take, targetType }) {
    return prisma.auditLog.findMany({
        where: targetType ? { targetType } : undefined,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: { actor: { select: publicUser } },
    });
}

export function countAuditLogs(targetType) {
    return prisma.auditLog.count({ where: targetType ? { targetType } : undefined });
}

export function createAuditLog(data) {
    return prisma.auditLog.create({ data });
}

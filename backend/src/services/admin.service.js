import * as admin from '../repositories/admin.repository.js';

const REPORT_TARGETS = ['THREAD', 'REPLY', 'GROUP', 'PROFILE'];
const REPORT_STATUSES = ['OPEN', 'RESOLVED', 'DISMISSED'];
const fail = (message, statusCode) => Object.assign(new Error(message), { statusCode });
const pagination = (query) => ({
    page: Math.max(1, Number.parseInt(query.page, 10) || 1),
    limit: Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20)),
});

export async function getDashboardService() {
    return admin.getAdminDashboardMetrics();
}

export async function createReportService(reporterId, payload = {}) {
    const { targetType, targetId, reason } = payload;
    if (!REPORT_TARGETS.includes(targetType)) {
        throw fail('Tipo de conteúdo inválido', 400);
    }
    if (typeof targetId !== 'string' || !targetId.trim()) {
        throw fail('O conteúdo denunciado é obrigatório', 400);
    }
    if (typeof reason !== 'string' || reason.trim().length < 10 || reason.trim().length > 1000) {
        throw fail('Descreva o motivo da denúncia (de 10 a 1000 caracteres)', 400);
    }

    const target = await admin.findReportTarget(targetType, targetId);
    if (!target || (targetType === 'PROFILE' && target.isBlocked)) {
        throw fail('Conteúdo não encontrado ou indisponível', 404);
    }

    const ownerId = targetType === 'GROUP' ? target.creatorId : target.userId;
    if (targetType === 'PROFILE' ? target.id === reporterId : ownerId === reporterId) {
        throw fail('Você não pode denunciar seu próprio conteúdo', 403);
    }

    try {
        return await admin.createReport({
            targetType,
            targetId: target.id,
            reason: reason.trim(),
            reporterId,
        });
    } catch (error) {
        if (error.code === 'P2002') {
            throw fail('Você já denunciou este conteúdo', 409);
        }
        throw error;
    }
}

export async function listReportsService(query = {}) {
    const { page, limit } = pagination(query);
    const status = query.status ? String(query.status).toUpperCase() : undefined;
    if (status && !REPORT_STATUSES.includes(status)) throw fail('Filtro de status inválido', 400);
    const whereStatus = status;
    const [reports, total] = await Promise.all([
        admin.findReports({ status: whereStatus, skip: (page - 1) * limit, take: limit }),
        admin.countReports(whereStatus),
    ]);
    const items = await Promise.all(reports.map(async (report) => ({
        ...report,
        target: await admin.findReportTarget(report.targetType, report.targetId),
    })));
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function resolveReportService(adminId, reportId, payload = {}) {
    const { status, resolution } = payload;
    if (!['RESOLVED', 'DISMISSED'].includes(status)) {
        throw fail('A decisão deve ser RESOLVED ou DISMISSED', 400);
    }
    if (resolution !== undefined && (typeof resolution !== 'string' || resolution.trim().length > 1000)) {
        throw fail('A observação deve ter no máximo 1000 caracteres', 400);
    }
    const report = await admin.findReportById(reportId);
    if (!report) throw fail('Denúncia não encontrada', 404);
    if (report.status !== 'OPEN') throw fail('Esta denúncia já foi analisada', 409);

    const updated = await admin.updateReport(reportId, {
        status,
        resolution: resolution?.trim() || null,
        reviewerId: adminId,
        reviewedAt: new Date(),
    });
    await recordAdminAction(adminId, `REPORT_${status}`, 'REPORT', reportId, {
        targetType: report.targetType,
        targetId: report.targetId,
    });
    return updated;
}

export async function listAuditLogsService(query = {}) {
    const { page, limit } = pagination(query);
    const targetType = typeof query.targetType === 'string' ? query.targetType.trim() : undefined;
    const [items, total] = await Promise.all([
        admin.listAuditLogs({ skip: (page - 1) * limit, take: limit, targetType }),
        admin.countAuditLogs(targetType),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export function recordAdminAction(actorId, action, targetType, targetId, details = {}) {
    const safeDetails = JSON.parse(JSON.stringify(details));
    return admin.createAuditLog({ actorId, action, targetType, targetId: String(targetId), details: safeDetails });
}

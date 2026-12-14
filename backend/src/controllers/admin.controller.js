import * as admin from '../services/admin.service.js';

const run = (fn, status = 200) => async (req, res, next) => {
    try {
        return res.status(status).json(await fn(req));
    } catch (error) {
        return next(error);
    }
};

export const getDashboard = run(() => admin.getDashboardService());
export const listReports = run((req) => admin.listReportsService(req.query));
export const reviewReport = run((req) => admin.resolveReportService(req.user.id, req.params.id, req.body));
export const listAuditLogs = run((req) => admin.listAuditLogsService(req.query));
export const createReport = run((req) => admin.createReportService(req.user.id, req.body), 201);

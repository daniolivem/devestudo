import api from './api';

export const getDashboardMetrics = async () => (await api.get('/admin/dashboard')).data;
export const listReports = async (params = {}) => (await api.get('/admin/reports', { params })).data;
export const reviewReport = async (id, payload) => (await api.patch(`/admin/reports/${id}`, payload)).data;
export const listAuditLogs = async (params = {}) => (await api.get('/admin/audit-logs', { params })).data;
export const createReport = async (payload) => (await api.post('/reports', payload)).data;

import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { createReportService, listReportsService, resolveReportService } from '../src/services/admin.service.js';
import { getAllUsersService } from '../src/services/user.service.js';
import prisma from '../src/config/database.js';
import { generateToken } from '../src/utils/jwt.js';

test('admin endpoints and report creation require authentication', async () => {
    for (const [method, path] of [
        ['get', '/api/admin/dashboard'],
        ['get', '/api/admin/reports'],
        ['patch', '/api/admin/reports/report-id'],
        ['get', '/api/admin/audit-logs'],
        ['post', '/api/reports'],
    ]) {
        const response = await request(app)[method](path).send({});
        assert.equal(response.status, 401, `${method.toUpperCase()} ${path}`);
    }
});

test('a normal account cannot access the moderation queue or resolve reports', async () => {
    const suffix = Date.now().toString(36);
    const user = await prisma.user.create({
        data: {
            name: 'Report Authorization Test',
            username: `report-test-${suffix}`,
            email: `report-test-${suffix}@example.test`,
            password: 'not-used-by-this-test',
            role: 'STUDENT',
        },
    });
    try {
        const token = generateToken({ id: user.id, role: 'ADMIN' });
        const queue = await request(app)
            .get('/api/admin/reports')
            .set('Authorization', `Bearer ${token}`);
        const resolution = await request(app)
            .patch('/api/admin/reports/report-id')
            .set('Authorization', `Bearer ${token}`)
            .send({ status: 'RESOLVED' });
        assert.equal(queue.status, 403);
        assert.equal(resolution.status, 403);
    } finally {
        await prisma.user.delete({ where: { id: user.id } });
    }
});

test('a normal account cannot list closed groups or filter by pending requests', async () => {
    const suffix = Date.now().toString(36);
    const user = await prisma.user.create({
        data: {
            name: 'Group Filter Authorization Test',
            username: `group-filter-${suffix}`,
            email: `group-filter-${suffix}@example.test`,
            password: 'not-used-by-this-test',
            role: 'STUDENT',
        },
    });
    try {
        const token = generateToken({ id: user.id, role: 'STUDENT' });
        for (const query of ['status=CLOSED', 'status=ALL', 'pending=true']) {
            const response = await request(app)
                .get(`/api/groups?${query}`)
                .set('Authorization', `Bearer ${token}`);
            assert.equal(response.status, 403, query);
        }
    } finally {
        await prisma.user.delete({ where: { id: user.id } });
    }
});

test('report validation rejects invalid target, missing content, and short reasons without database access', async () => {
    await assert.rejects(
        createReportService('user-id', { targetType: 'INVALID', targetId: 'target', reason: 'Reason long enough' }),
        { statusCode: 400 },
    );
    await assert.rejects(
        createReportService('user-id', { targetType: 'THREAD', targetId: '', reason: 'Reason long enough' }),
        { statusCode: 400 },
    );
    await assert.rejects(
        createReportService('user-id', { targetType: 'PROFILE', targetId: 'profile', reason: 'short' }),
        { statusCode: 400 },
    );
});

test('report review and list filters validate status before database access', async () => {
    await assert.rejects(listReportsService({ status: 'UNKNOWN' }), { statusCode: 400 });
    await assert.rejects(resolveReportService('admin-id', 'report-id', { status: 'OPEN' }), { statusCode: 400 });
});

test('user search rejects invalid role, status, sorting and direction before database access', async () => {
    await assert.rejects(getAllUsersService({ page: '1', role: 'ROOT' }), { statusCode: 400 });
    await assert.rejects(getAllUsersService({ page: '1', status: 'deleted' }), { statusCode: 400 });
    await assert.rejects(getAllUsersService({ page: '1', sort: 'password' }), { statusCode: 400 });
    await assert.rejects(getAllUsersService({ page: '1', order: 'sideways' }), { statusCode: 400 });
});

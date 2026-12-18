import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcrypt';

import app from '../src/app.js';
import prisma from '../src/config/database.js';

const originalFindUnique = prisma.user.findUnique;
const originalUpdate = prisma.user.update;
const originalJwtSecret = process.env.JWT_SECRET;
const email = 'single-session@example.test';
const password = 'Senha1234';
const userId = 'single-session-user';

test('a new login replaces the previous session and logout revokes the current one', async () => {
    process.env.JWT_SECRET = 'single-session-test-secret';
    const passwordHash = await bcrypt.hash(password, 4);
    let sessionVersion = 0;

    prisma.user.findUnique = async ({ where }) => {
        if (where.email !== email && where.id !== userId) return null;
        return {
            id: userId,
            name: 'Single Session Test',
            username: 'single-session',
            email,
            password: passwordHash,
            role: 'STUDENT',
            photo: null,
            isBlocked: false,
            sessionVersion,
        };
    };
    prisma.user.update = async ({ where, data }) => {
        assert.equal(where.id, userId);
        sessionVersion += data.sessionVersion.increment;
        return { sessionVersion };
    };

    try {
        const firstLogin = await request(app)
            .post('/api/auth/login')
            .send({ email, password });
        const secondLogin = await request(app)
            .post('/api/auth/login')
            .send({ email, password });

        assert.equal(firstLogin.status, 200);
        assert.equal(secondLogin.status, 200);

        const oldSessionLogout = await request(app)
            .post('/api/auth/logout')
            .set('Authorization', `Bearer ${firstLogin.body.token}`);
        assert.equal(oldSessionLogout.status, 401);

        const oldSessionProfile = await request(app)
            .get('/api/profile')
            .set('Authorization', `Bearer ${firstLogin.body.token}`);
        assert.equal(oldSessionProfile.status, 401);

        const currentSessionLogout = await request(app)
            .post('/api/auth/logout')
            .set('Authorization', `Bearer ${secondLogin.body.token}`);
        assert.equal(currentSessionLogout.status, 200);

        const repeatedLogout = await request(app)
            .post('/api/auth/logout')
            .set('Authorization', `Bearer ${secondLogin.body.token}`);
        assert.equal(repeatedLogout.status, 401);
    } finally {
        prisma.user.findUnique = originalFindUnique;
        prisma.user.update = originalUpdate;
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    }
});

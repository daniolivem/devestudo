import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import 'dotenv/config';

import app from '../src/app.js';
import { generateToken } from '../src/utils/jwt.js';

const protectedRoutes = [
    ['GET', '/api/users'],
    ['GET', '/api/profile'],
    ['GET', '/api/profile/public/test.user'],
    ['PUT', '/api/profile'],
    ['PUT', '/api/profile/password'],
    ['GET', '/api/mentors'],
    ['PUT', '/api/mentors/profile'],
    ['GET', '/api/groups'],
    ['GET', '/api/groups/00000000-0000-0000-0000-000000000000'],
    ['POST', '/api/groups'],
    ['POST', '/api/groups/participar'],
    ['GET', '/api/groups/00000000-0000-0000-0000-000000000000/posts'],
    ['POST', '/api/groups/00000000-0000-0000-0000-000000000000/posts'],
    ['POST', '/api/groups/00000000-0000-0000-0000-000000000000/posts/00000000-0000-0000-0000-000000000000/replies'],
    ['DELETE', '/api/groups/00000000-0000-0000-0000-000000000000/posts/00000000-0000-0000-0000-000000000000'],
    ['DELETE', '/api/groups/00000000-0000-0000-0000-000000000000/posts/00000000-0000-0000-0000-000000000000/replies/00000000-0000-0000-0000-000000000000'],
    ['PATCH', '/api/groups/aprovar'],
    ['GET', '/api/mentorships'],
    ['POST', '/api/mentorships'],
    ['PATCH', '/api/mentorships/00000000-0000-0000-0000-000000000000/status'],
    ['POST', '/api/mentorships/00000000-0000-0000-0000-000000000000/avaliar'],
    ['GET', '/api/categories'],
    ['POST', '/api/categories'],
    ['PUT', '/api/categories/00000000-0000-0000-0000-000000000000'],
    ['DELETE', '/api/categories/00000000-0000-0000-0000-000000000000'],
    ['GET', '/api/auth/me'],
    ['GET', '/api/threads'],
    ['POST', '/api/threads'],
    ['GET', '/api/threads/00000000-0000-0000-0000-000000000000'],
    ['PATCH', '/api/threads/00000000-0000-0000-0000-000000000000'],
    ['DELETE', '/api/threads/00000000-0000-0000-0000-000000000000'],
    ['GET', '/api/threads/00000000-0000-0000-0000-000000000000/replies'],
    ['POST', '/api/threads/00000000-0000-0000-0000-000000000000/replies'],
    ['POST', '/api/threads/00000000-0000-0000-0000-000000000000/respostas'],
    ['PUT', '/api/threads/00000000-0000-0000-0000-000000000000/vote'],
    ['POST', '/api/threads/00000000-0000-0000-0000-000000000000/vote'],
    ['DELETE', '/api/threads/00000000-0000-0000-0000-000000000000/vote'],
    ['DELETE', '/api/replies/00000000-0000-0000-0000-000000000000'],
    ['PUT', '/api/replies/00000000-0000-0000-0000-000000000000/vote'],
    ['POST', '/api/replies/00000000-0000-0000-0000-000000000000/vote'],
    ['DELETE', '/api/replies/00000000-0000-0000-0000-000000000000/vote'],
    ['POST', '/api/reply'],
    ['POST', '/api/vote'],
];

test('health route is available', async () => {
    const response = await request(app).get('/api');

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, { message: 'API working' });
});

test('register rejects missing required fields', async () => {
    const response = await request(app)
        .post('/api/auth/register')
        .send({});

    assert.equal(response.status, 400);
});

test('login rejects malformed JSON', async () => {
    const response = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{');

    assert.equal(response.status, 400);
});

for (const [method, path] of protectedRoutes) {
    test(`${method} ${path} requires authentication`, async () => {
        const response = await request(app)[method.toLowerCase()](path);

        assert.equal(response.status, 401);
    });
}

const tokenFor = (role) => generateToken({
    id: '00000000-0000-0000-0000-000000000001',
    role,
});

test('forum session rejects a valid JWT when its user does not exist', async () => {
    const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tokenFor('ADMIN')}`);

    assert.equal(response.status, 401);
});

const roleDeniedRoutes = [
    ['GET', '/api/users', 'STUDENT', 401],
    ['PUT', '/api/mentors/profile', 'STUDENT', 403],
    ['POST', '/api/groups', 'STUDENT', 401],
    ['POST', '/api/mentorships', 'ADMIN', 403],
];

for (const [method, path, role, expectedStatus] of roleDeniedRoutes) {
    test(`${method} ${path} rejects authenticated ${role}`, async () => {
        const response = await request(app)
            [method.toLowerCase()](path)
            .set('Authorization', `Bearer ${tokenFor(role)}`);

        assert.equal(response.status, expectedStatus);
    });
}

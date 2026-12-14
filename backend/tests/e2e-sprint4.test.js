import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcrypt';
import 'dotenv/config';

import app from '../src/app.js';
import prisma from '../src/config/database.js';

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const password = 'Senha1234';
const studentEmail = `student.e2e.${suffix}@example.com`;
const mentorEmail = `mentor.e2e.${suffix}@example.com`;
const otherMentorEmail = `other.mentor.e2e.${suffix}@example.com`;
const adminEmail = `admin.e2e.${suffix}@example.com`;
const extraUserEmail = `extra.e2e.${suffix}@example.com`;
const createdEmails = [studentEmail, mentorEmail, otherMentorEmail, adminEmail, extraUserEmail];
const createdCategoryIds = [];

async function registerAndLogin(email, name, role = 'STUDENT') {
    const username = email.split('@')[0].replace(/[^a-z0-9._-]/gi, '-').slice(0, 30).toLowerCase();
    const register = await request(app)
        .post('/api/auth/register')
        .send({ name, username, email, password, confirmPassword: password, role });

    assert.equal(register.status, 201, JSON.stringify(register.body));

    const login = await request(app)
        .post('/api/auth/login')
        .send({ email, password });

    assert.equal(login.status, 200, JSON.stringify(login.body));
    assert.ok(login.body.token);
    assert.equal(login.body.user.email, email);

    return { token: login.body.token, user: login.body.user };
}

async function createAdminAndLogin() {
    const passwordHash = await bcrypt.hash(password, 10);

    const admin = await prisma.user.create({
        data: {
            name: 'Admin E2E',
            username: `admin-${suffix.slice(-8)}`,
            email: adminEmail,
            password: passwordHash,
            role: 'ADMIN',
        },
    });

    const login = await request(app)
        .post('/api/auth/login')
        .send({ email: adminEmail, password });

    assert.equal(login.status, 200, JSON.stringify(login.body));

    return { token: login.body.token, user: { ...login.body.user, id: admin.id } };
}

test('Sprint 4 integration: auth, groups, mentorship, categories and Prisma', { timeout: 180000 }, async () => {
    try {
        // ------------------------------------------------------------
        // Conectividade com o banco e criptografia bcrypt
        // ------------------------------------------------------------
        const [{ ok }] = await prisma.$queryRaw`SELECT 1 AS ok`;
        assert.equal(Number(ok), 1);

        const student = await registerAndLogin(studentEmail, 'Aluno E2E', 'STUDENT');
        const mentor = await registerAndLogin(mentorEmail, 'Mentor E2E', 'MENTOR');
        const otherMentor = await registerAndLogin(otherMentorEmail, 'Outro Mentor E2E', 'MENTOR');
        const admin = await createAdminAndLogin();

        const studentDb = await prisma.user.findUnique({ where: { email: studentEmail } });
        const mentorDb = await prisma.user.findUnique({ where: { email: mentorEmail } });

        assert.ok(studentDb);
        assert.ok(mentorDb);
        assert.notEqual(studentDb.password, password);
        assert.equal(await bcrypt.compare(password, studentDb.password), true);
        assert.equal(await bcrypt.compare(password, mentorDb.password), true);

        const updateMentorBio = await request(app)
            .put('/api/profile')
            .set('Authorization', `Bearer ${mentor.token}`)
            .send({
                name: 'Mentor E2E',
                bio: 'Mentor de desenvolvimento web.',
                githubUrl: 'https://github.com/mentor-e2e',
                linkedinUrl: 'https://www.linkedin.com/in/mentor-e2e',
            });
        assert.equal(updateMentorBio.status, 200, JSON.stringify(updateMentorBio.body));
        assert.equal(updateMentorBio.body.user.bio, 'Mentor de desenvolvimento web.');
        assert.equal(updateMentorBio.body.user.socialNetwork, 'https://github.com/mentor-e2e');
        assert.equal(updateMentorBio.body.user.linkedinUrl, 'https://www.linkedin.com/in/mentor-e2e');

        const updateMentorPreferences = await request(app)
            .put('/api/mentors/profile')
            .set('Authorization', `Bearer ${mentor.token}`)
            .send({
                mentorTechnologies: ['React'],
                calendlyUrl: 'https://calendly.com/mentor-e2e',
                contactMethod: 'Google Meet',
            });
        assert.equal(updateMentorPreferences.status, 200, JSON.stringify(updateMentorPreferences.body));
        assert.equal(updateMentorPreferences.body.contactMethod, 'Google Meet');

        const publicProfile = await request(app)
            .get(`/api/profile/public/${mentor.user.username}`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(publicProfile.status, 200, JSON.stringify(publicProfile.body));
        assert.equal(publicProfile.body.user.username, mentor.user.username);
        assert.equal(publicProfile.body.user.name, 'Mentor E2E');
        assert.equal(publicProfile.body.user.socialNetwork, 'https://github.com/mentor-e2e');
        assert.equal(publicProfile.body.user.linkedinUrl, 'https://www.linkedin.com/in/mentor-e2e');
        assert.equal(publicProfile.body.user.contactMethod, 'Google Meet');
        assert.equal(Object.hasOwn(publicProfile.body.user, 'id'), false);
        assert.equal(Object.hasOwn(publicProfile.body.user, 'email'), false);

        const duplicateUsername = await request(app)
            .put('/api/profile')
            .set('Authorization', `Bearer ${student.token}`)
            .send({ username: mentor.user.username });
        assert.equal(duplicateUsername.status, 409);

        const weakPassword = await request(app)
            .post('/api/auth/register')
            .send({
                name: 'Senha Fraca',
                username: `weak-${suffix.slice(-8)}`,
                email: `weak.e2e.${suffix}@example.com`,
                password: '123',
                confirmPassword: '123',
                role: 'STUDENT',
            });
        assert.equal(weakPassword.status, 400);

        const duplicate = await request(app)
            .post('/api/auth/register')
            .send({ name: 'Duplicado', username: `duplicate-${suffix.slice(-8)}`, email: studentEmail, password, confirmPassword: password, role: 'STUDENT' });
        assert.equal(duplicate.status, 409);

        // ------------------------------------------------------------
        // Autenticação obrigatória e RBAC
        // ------------------------------------------------------------
        const anonymousGroups = await request(app).get('/api/groups');
        assert.equal(anonymousGroups.status, 401);
        assert.equal(anonymousGroups.body.success, false);

        const studentCreatesGroup = await request(app)
            .post('/api/groups')
            .set('Authorization', `Bearer ${student.token}`)
            .send({ name: 'Grupo bloqueado' });
        assert.equal(studentCreatesGroup.status, 403);

        // ------------------------------------------------------------
        // Grupos: GET real, criação, entrada PENDING, aprovação, edição e exclusão
        // ------------------------------------------------------------
        const listBefore = await request(app)
            .get('/api/groups')
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(listBefore.status, 200);
        assert.ok(Array.isArray(listBefore.body));

        const createGroup = await request(app)
            .post('/api/groups')
            .set('Authorization', `Bearer ${mentor.token}`)
            .send({
                name: `Grupo E2E ${suffix}`,
                description: 'Grupo criado pelo teste de integração',
                technology: 'JavaScript',
                level: 'Iniciante',
                availability: 'Seg-Sex noite',
                materialsUrl: 'https://example.com/materiais',
            });
        assert.equal(createGroup.status, 201, JSON.stringify(createGroup.body));
        assert.equal(createGroup.body.group.name, `Grupo E2E ${suffix}`);
        assert.equal(createGroup.body.group.availability, 'Seg-Sex noite');

        const groupId = createGroup.body.group.id;
        const groupDb = await prisma.group.findUnique({ where: { id: groupId } });
        assert.ok(groupDb);
        assert.equal(groupDb.creatorId, mentor.user.id);
        assert.equal(groupDb.availability, 'Seg-Sex noite');

        const studentDeletesGroup = await request(app)
            .delete(`/api/groups/${groupId}`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(studentDeletesGroup.status, 403);

        const otherMentorDeletesGroup = await request(app)
            .delete(`/api/groups/${groupId}`)
            .set('Authorization', `Bearer ${otherMentor.token}`);
        assert.equal(otherMentorDeletesGroup.status, 403);

        const adminTestGroup = await request(app)
            .post('/api/groups')
            .set('Authorization', `Bearer ${mentor.token}`)
            .send({ name: `Grupo para admin E2E ${suffix}` });
        assert.equal(adminTestGroup.status, 201, JSON.stringify(adminTestGroup.body));

        const adminDeletesAnyGroup = await request(app)
            .delete(`/api/groups/${adminTestGroup.body.group.id}`)
            .set('Authorization', `Bearer ${admin.token}`);
        assert.equal(adminDeletesAnyGroup.status, 200, JSON.stringify(adminDeletesAnyGroup.body));

        const groupDetails = await request(app)
            .get(`/api/groups/${groupId}`)
            .set('Authorization', `Bearer ${mentor.token}`);
        assert.equal(groupDetails.status, 200, JSON.stringify(groupDetails.body));
        assert.equal(groupDetails.body.group.description, 'Grupo criado pelo teste de integração');

        const join = await request(app)
            .post('/api/groups/participar')
            .set('Authorization', `Bearer ${student.token}`)
            .send({ groupId });
        assert.equal(join.status, 201, JSON.stringify(join.body));
        assert.equal(join.body.membership.status, 'PENDING');

        const joinAgain = await request(app)
            .post('/api/groups/participar')
            .set('Authorization', `Bearer ${student.token}`)
            .send({ groupId });
        assert.equal(joinAgain.status, 409);

        const membershipPending = await prisma.groupMember.findUnique({
            where: { userId_groupId: { userId: student.user.id, groupId } },
        });
        assert.equal(membershipPending.status, 'PENDING');

        const studentRemovesAnotherMember = await request(app)
            .post('/api/groups/remove')
            .set('Authorization', `Bearer ${student.token}`)
            .send({ groupId, memberId: membershipPending.id });
        assert.equal(studentRemovesAnotherMember.status, 403);

        const otherMentorRemovesMember = await request(app)
            .post('/api/groups/remove')
            .set('Authorization', `Bearer ${otherMentor.token}`)
            .send({ groupId, memberId: membershipPending.id });
        assert.equal(otherMentorRemovesMember.status, 403);

        const ownerDetailsWithRequest = await request(app)
            .get(`/api/groups/${groupId}`)
            .set('Authorization', `Bearer ${mentor.token}`);
        assert.equal(ownerDetailsWithRequest.status, 200);
        assert.equal(ownerDetailsWithRequest.body.group.members[0].status, 'PENDING');

        const studentDetailsWithRequest = await request(app)
            .get(`/api/groups/${groupId}`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(studentDetailsWithRequest.status, 200);
        assert.equal(studentDetailsWithRequest.body.group.members.length, 1);
        assert.equal(studentDetailsWithRequest.body.group.members[0].status, 'PENDING');

        const pendingMemberPosts = await request(app)
            .get(`/api/groups/${groupId}/posts`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(pendingMemberPosts.status, 403);

        const mentorAnnouncement = await request(app)
            .post(`/api/groups/${groupId}/posts`)
            .set('Authorization', `Bearer ${mentor.token}`)
            .send({
                type: 'ANNOUNCEMENT',
                title: 'Plano da semana',
                content: 'Vamos estudar fundamentos de JavaScript.',
            });
        assert.equal(mentorAnnouncement.status, 201, JSON.stringify(mentorAnnouncement.body));
        assert.equal(mentorAnnouncement.body.post.type, 'ANNOUNCEMENT');

        const pendingMemberPost = await request(app)
            .post(`/api/groups/${groupId}/posts`)
            .set('Authorization', `Bearer ${student.token}`)
            .send({
                type: 'DISCUSSION',
                title: 'Dúvida de JavaScript',
                content: 'Como funciona o escopo léxico?',
            });
        assert.equal(pendingMemberPost.status, 403);

        const studentApproves = await request(app)
            .patch('/api/groups/aprovar')
            .set('Authorization', `Bearer ${student.token}`)
            .send({ groupId, memberId: membershipPending.id, status: 'APPROVED' });
        assert.equal(studentApproves.status, 403);

        const approve = await request(app)
            .patch('/api/groups/aprovar')
            .set('Authorization', `Bearer ${mentor.token}`)
            .send({ groupId, memberId: membershipPending.id, status: 'APPROVED' });
        assert.equal(approve.status, 200, JSON.stringify(approve.body));
        assert.equal(approve.body.membership.status, 'APPROVED');

        const studentAnnouncement = await request(app)
            .post(`/api/groups/${groupId}/posts`)
            .set('Authorization', `Bearer ${student.token}`)
            .send({
                type: 'ANNOUNCEMENT',
                title: 'Aviso indevido',
                content: 'Alunos não podem publicar avisos.',
            });
        assert.equal(studentAnnouncement.status, 403);

        const studentDiscussion = await request(app)
            .post(`/api/groups/${groupId}/posts`)
            .set('Authorization', `Bearer ${student.token}`)
            .send({
                type: 'DISCUSSION',
                title: 'Dúvida de JavaScript',
                content: 'Como funciona o escopo léxico?',
            });
        assert.equal(studentDiscussion.status, 201, JSON.stringify(studentDiscussion.body));

        const studentReply = await request(app)
            .post(`/api/groups/${groupId}/posts/${studentDiscussion.body.post.id}/replies`)
            .set('Authorization', `Bearer ${student.token}`)
            .send({ content: 'O escopo é definido pela posição da função no código.' });
        assert.equal(studentReply.status, 201, JSON.stringify(studentReply.body));

        const studentPosts = await request(app)
            .get(`/api/groups/${groupId}/posts`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(studentPosts.status, 200, JSON.stringify(studentPosts.body));
        assert.equal(studentPosts.body.posts.length, 2);
        assert.equal(
            studentPosts.body.posts.find((post) => post.id === studentDiscussion.body.post.id).replies.length,
            1
        );

        const studentDeletesMentorAnnouncement = await request(app)
            .delete(`/api/groups/${groupId}/posts/${mentorAnnouncement.body.post.id}`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(studentDeletesMentorAnnouncement.status, 403);

        const mentorReply = await request(app)
            .post(`/api/groups/${groupId}/posts/${studentDiscussion.body.post.id}/replies`)
            .set('Authorization', `Bearer ${mentor.token}`)
            .send({ content: 'Outra observação para o grupo.' });
        assert.equal(mentorReply.status, 201, JSON.stringify(mentorReply.body));

        const studentDeletesMentorReply = await request(app)
            .delete(`/api/groups/${groupId}/posts/${studentDiscussion.body.post.id}/replies/${mentorReply.body.reply.id}`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(studentDeletesMentorReply.status, 403);

        const studentDeletesOwnReply = await request(app)
            .delete(`/api/groups/${groupId}/posts/${studentDiscussion.body.post.id}/replies/${studentReply.body.reply.id}`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(studentDeletesOwnReply.status, 200);

        const studentDeletesOwnPost = await request(app)
            .delete(`/api/groups/${groupId}/posts/${studentDiscussion.body.post.id}`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(studentDeletesOwnPost.status, 200);

        const membershipApproved = await prisma.groupMember.findUnique({
            where: { userId_groupId: { userId: student.user.id, groupId } },
        });
        assert.equal(membershipApproved.status, 'APPROVED');

        const listWithMember = await request(app)
            .get('/api/groups')
            .set('Authorization', `Bearer ${student.token}`);
        const listedGroup = listWithMember.body.find((group) => group.id === groupId);
        assert.ok(listedGroup);
        assert.equal(listedGroup.members.length, 1);
        assert.equal(listedGroup.members[0].user.id, student.user.id);

        const leave = await request(app)
            .post('/api/groups/leave')
            .set('Authorization', `Bearer ${student.token}`)
            .send({ groupId });
        assert.equal(leave.status, 200, JSON.stringify(leave.body));

        const formerMemberPosts = await request(app)
            .get(`/api/groups/${groupId}/posts`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(formerMemberPosts.status, 403);

        const membershipAfterLeave = await prisma.groupMember.findUnique({
            where: { userId_groupId: { userId: student.user.id, groupId } },
        });
        assert.equal(membershipAfterLeave, null);

        const updateGroup = await request(app)
            .put(`/api/groups/${groupId}`)
            .set('Authorization', `Bearer ${mentor.token}`)
            .send({ name: `Grupo E2E atualizado ${suffix}`, availability: 'Fim de semana' });
        assert.equal(updateGroup.status, 200, JSON.stringify(updateGroup.body));
        assert.equal(updateGroup.body.group.name, `Grupo E2E atualizado ${suffix}`);
        assert.equal(updateGroup.body.group.availability, 'Fim de semana');

        const groupUpdatedDb = await prisma.group.findUnique({ where: { id: groupId } });
        assert.equal(groupUpdatedDb.availability, 'Fim de semana');

        // Reentrada e remoção de membro pelo mentor
        const rejoin = await request(app)
            .post('/api/groups/join')
            .set('Authorization', `Bearer ${student.token}`)
            .send({ groupId });
        assert.equal(rejoin.status, 201);

        const rejoinMembership = await prisma.groupMember.findUnique({
            where: { userId_groupId: { userId: student.user.id, groupId } },
        });

        const removeMember = await request(app)
            .post('/api/groups/remove')
            .set('Authorization', `Bearer ${mentor.token}`)
            .send({ groupId, memberId: rejoinMembership.id });
        assert.equal(removeMember.status, 200, JSON.stringify(removeMember.body));

        const removedMembership = await prisma.groupMember.findUnique({
            where: { userId_groupId: { userId: student.user.id, groupId } },
        });
        assert.equal(removedMembership, null);

        const deleteGroup = await request(app)
            .delete(`/api/groups/${groupId}`)
            .set('Authorization', `Bearer ${mentor.token}`);
        assert.equal(deleteGroup.status, 200, JSON.stringify(deleteGroup.body));

        const deletedGroup = await prisma.group.findUnique({ where: { id: groupId } });
        assert.equal(deletedGroup, null);
        assert.equal(await prisma.groupPost.count({ where: { groupId } }), 0);
        assert.equal(await prisma.groupPostReply.count({ where: { post: { groupId } } }), 0);

        // ------------------------------------------------------------
        // Mentoria: solicitação real, aprovação e avaliação via /mentorias/avaliar
        // ------------------------------------------------------------
        const requestMentorship = await request(app)
            .post('/api/mentorships')
            .set('Authorization', `Bearer ${student.token}`)
            .send({
                mentorId: mentor.user.id,
                message: 'Quero revisar meu projeto.',
                email: 'aluno.integracao@email.com',
            });
        assert.equal(requestMentorship.status, 201, JSON.stringify(requestMentorship.body));
        assert.equal(requestMentorship.body.mentorship.status, 'REQUESTED');
        assert.equal(requestMentorship.body.mentorship.message, 'Quero revisar meu projeto.');
        assert.equal(requestMentorship.body.mentorship.email, 'aluno.integracao@email.com');

        const mentorshipId = requestMentorship.body.mentorship.id;

        const duplicateMentorship = await request(app)
            .post('/api/mentorships')
            .set('Authorization', `Bearer ${student.token}`)
            .send({
                mentorId: mentor.user.id,
                message: 'Nova solicitação.',
                email: 'aluno.integracao@email.com',
            });
        assert.equal(duplicateMentorship.status, 409);

        const mentorList = await request(app)
            .get('/api/mentorships')
            .set('Authorization', `Bearer ${mentor.token}`);
        assert.equal(mentorList.status, 200);
        assert.ok(mentorList.body.some((item) => item.id === mentorshipId));

        const studentApprovesMentorship = await request(app)
            .patch(`/api/mentorships/${mentorshipId}/status`)
            .set('Authorization', `Bearer ${student.token}`)
            .send({ status: 'APPROVED' });
        assert.equal(studentApprovesMentorship.status, 403);

        const approveMentorship = await request(app)
            .patch(`/api/mentorships/${mentorshipId}/status`)
            .set('Authorization', `Bearer ${mentor.token}`)
            .send({ status: 'APPROVED' });
        assert.equal(approveMentorship.status, 200, JSON.stringify(approveMentorship.body));

        const studentMessagesBeforeSend = await request(app)
            .get(`/api/mentorships/${mentorshipId}/messages`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(studentMessagesBeforeSend.status, 200, JSON.stringify(studentMessagesBeforeSend.body));
        assert.equal(studentMessagesBeforeSend.body.locked, false);

        const studentChatSend = await request(app)
            .post(`/api/mentorships/${mentorshipId}/messages`)
            .set('Authorization', `Bearer ${student.token}`)
            .send({ content: 'Olá, posso conversar às 18h?' });
        assert.equal(studentChatSend.status, 201, JSON.stringify(studentChatSend.body));

        const mentorChatSend = await request(app)
            .post(`/api/mentorships/${mentorshipId}/messages`)
            .set('Authorization', `Bearer ${mentor.token}`)
            .send({ content: 'Pode sim, às 18h.' });
        assert.equal(mentorChatSend.status, 201, JSON.stringify(mentorChatSend.body));

        const mentorUnreadList = await request(app)
            .get('/api/mentorships')
            .set('Authorization', `Bearer ${mentor.token}`);
        const mentorUnreadMentorship = mentorUnreadList.body.find((item) => item.id === mentorshipId);
        assert.equal(mentorUnreadMentorship.mentorUnreadCount, 1);

        const mentorMessages = await request(app)
            .get(`/api/mentorships/${mentorshipId}/messages`)
            .set('Authorization', `Bearer ${mentor.token}`);
        assert.equal(mentorMessages.status, 200, JSON.stringify(mentorMessages.body));
        assert.equal(mentorMessages.body.locked, false);
        assert.equal(mentorMessages.body.messages.length, 2);

        const studentUnreadList = await request(app)
            .get('/api/mentorships')
            .set('Authorization', `Bearer ${student.token}`);
        const studentUnreadMentorship = studentUnreadList.body.find((item) => item.id === mentorshipId);
        assert.equal(studentUnreadMentorship.studentUnreadCount, 1);

        const prematureEvaluation = await request(app)
            .post('/api/mentorias/avaliar')
            .set('Authorization', `Bearer ${student.token}`)
            .send({ mentorshipId, rating: 5, comment: 'Ainda não concluída' });
        assert.equal(prematureEvaluation.status, 400);

        const mentorEvaluation = await request(app)
            .post('/api/mentorias/avaliar')
            .set('Authorization', `Bearer ${mentor.token}`)
            .send({ mentorshipId, rating: 5, comment: 'Avaliação do mentor' });
        assert.equal(mentorEvaluation.status, 403);

        const completeMentorship = await request(app)
            .patch(`/api/mentorships/${mentorshipId}/status`)
            .set('Authorization', `Bearer ${mentor.token}`)
            .send({ status: 'COMPLETED' });
        assert.equal(completeMentorship.status, 200, JSON.stringify(completeMentorship.body));
        assert.equal(completeMentorship.body.mentorship.status, 'COMPLETED');

        const deletedMessages = await request(app)
            .get(`/api/mentorships/${mentorshipId}/messages`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.deepEqual(deletedMessages.body.messages, []);
        assert.equal(deletedMessages.body.deleted, true);

        const invalidRating = await request(app)
            .post('/api/mentorias/avaliar')
            .set('Authorization', `Bearer ${student.token}`)
            .send({ mentorshipId, rating: 6, comment: 'Nota inválida' });
        assert.equal(invalidRating.status, 400);

        const evaluate = await request(app)
            .post('/api/mentorias/avaliar')
            .set('Authorization', `Bearer ${student.token}`)
            .send({ mentorshipId, rating: 5, comment: 'Excelente mentoria' });
        assert.equal(evaluate.status, 200, JSON.stringify(evaluate.body));
        assert.equal(evaluate.body.mentorship.status, 'COMPLETED');
        assert.equal(evaluate.body.mentorship.rating, 5);

        const mentorshipDb = await prisma.mentorship.findUnique({ where: { id: mentorshipId } });
        assert.equal(mentorshipDb.status, 'COMPLETED');
        assert.equal(mentorshipDb.rating, 5);
        assert.equal(mentorshipDb.comment, 'Excelente mentoria');
        assert.equal(await prisma.mentorshipMessage.count({ where: { mentorshipId } }), 0);

        const duplicateEvaluation = await request(app)
            .post('/api/mentorias/avaliar')
            .set('Authorization', `Bearer ${student.token}`)
            .send({ mentorshipId, rating: 4, comment: 'Segunda avaliação' });
        assert.equal(duplicateEvaluation.status, 409);

        const publicMentorProfile = await request(app)
            .get(`/api/profile/public/${mentor.user.username}`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(publicMentorProfile.status, 200, JSON.stringify(publicMentorProfile.body));
        assert.equal(publicMentorProfile.body.user.bio, 'Mentor de desenvolvimento web.');
        assert.equal(publicMentorProfile.body.user.sessions, 1);
        assert.equal(publicMentorProfile.body.user.evaluations, 1);
        assert.equal(publicMentorProfile.body.user.rating, 5);
        assert.equal(publicMentorProfile.body.user.email, undefined);
        assert.equal(publicMentorProfile.body.user.id, undefined);

        const mentors = await request(app)
            .get('/api/mentors')
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(mentors.status, 200);
        const mentorItem = mentors.body.find((item) => item.id === mentor.user.id);
        assert.ok(mentorItem);
        assert.equal(mentorItem.rating, 5);
        assert.equal(mentorItem.sessions, 1);
        assert.equal(mentorItem.contactMethod, 'Google Meet');

        // ------------------------------------------------------------
        // Categorias: CRUD com JWT de admin e vínculo com thread
        // ------------------------------------------------------------
        const categoryName = `E2E Tech ${suffix}`;
        const createCategory = await request(app)
            .post('/api/categories')
            .set('Authorization', `Bearer ${admin.token}`)
            .send({ name: categoryName });
        assert.equal(createCategory.status, 201, JSON.stringify(createCategory.body));
        const categoryId = createCategory.body.category.id;
        createdCategoryIds.push(categoryId);

        const duplicateCategory = await request(app)
            .post('/api/categories')
            .set('Authorization', `Bearer ${admin.token}`)
            .send({ name: categoryName });
        assert.equal(duplicateCategory.status, 409);

        const updateCategory = await request(app)
            .put(`/api/categories/${categoryId}`)
            .set('Authorization', `Bearer ${admin.token}`)
            .send({ name: `${categoryName} atualizada` });
        assert.equal(updateCategory.status, 200, JSON.stringify(updateCategory.body));

        const categoryDb = await prisma.category.findUnique({ where: { id: categoryId } });
        assert.equal(categoryDb.name, `${categoryName} atualizada`);

        const createThread = await request(app)
            .post('/api/threads')
            .set('Authorization', `Bearer ${student.token}`)
            .send({
                title: `Tópico E2E ${suffix}`,
                content: 'Conteúdo do tópico de integração.',
                tags: [`${categoryName} atualizada`],
            });
        assert.equal(createThread.status, 201, JSON.stringify(createThread.body));
        const threadId = createThread.body.id;

        const authorVotesOnOwnThread = await request(app)
            .put(`/api/threads/${threadId}/vote`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(authorVotesOnOwnThread.status, 403);

        const otherUserVotesOnThread = await request(app)
            .put(`/api/threads/${threadId}/vote`)
            .set('Authorization', `Bearer ${mentor.token}`);
        assert.equal(otherUserVotesOnThread.status, 200);

        const otherUserRemovesThreadVote = await request(app)
            .delete(`/api/threads/${threadId}/vote`)
            .set('Authorization', `Bearer ${mentor.token}`);
        assert.equal(otherUserRemovesThreadVote.status, 200);

        const openThreads = await request(app)
            .get('/api/threads?resolved=false&sort=recent')
            .set('Authorization', `Bearer ${student.token}`);
        assert.ok(openThreads.body.items.some((item) => item.id === threadId));

        const resolveThread = await request(app)
            .patch(`/api/threads/${threadId}`)
            .set('Authorization', `Bearer ${student.token}`)
            .send({ resolved: true });
        assert.equal(resolveThread.status, 200);
        assert.equal(resolveThread.body.resolved, true);

        const resolvedThreads = await request(app)
            .get('/api/threads?resolved=true')
            .set('Authorization', `Bearer ${student.token}`);
        assert.ok(resolvedThreads.body.items.some((item) => item.id === threadId));

        const otherUserResolve = await request(app)
            .patch(`/api/threads/${threadId}`)
            .set('Authorization', `Bearer ${mentor.token}`)
            .send({ resolved: false });
        assert.equal(otherUserResolve.status, 403);

        const createThreadReplyOne = await request(app)
            .post(`/api/threads/${threadId}/replies`)
            .set('Authorization', `Bearer ${student.token}`)
            .send({ content: 'Primeira resposta paginada.' });
        assert.equal(createThreadReplyOne.status, 201);

        const createThreadReplyTwo = await request(app)
            .post(`/api/threads/${threadId}/replies`)
            .set('Authorization', `Bearer ${mentor.token}`)
            .send({ content: 'Segunda resposta paginada.' });
        assert.equal(createThreadReplyTwo.status, 201);

        const threadDetail = await request(app)
            .get(`/api/threads/${threadId}`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(Object.hasOwn(threadDetail.body, 'replies'), false);

        const firstReplyPage = await request(app)
            .get(`/api/threads/${threadId}/replies?page=1&limit=1`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(firstReplyPage.body.total, 2);
        assert.equal(firstReplyPage.body.totalPages, 2);
        assert.equal(firstReplyPage.body.items.length, 1);

        const secondReplyPage = await request(app)
            .get(`/api/threads/${threadId}/replies?page=2&limit=1`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(secondReplyPage.body.items.length, 1);
        assert.notEqual(firstReplyPage.body.items[0].id, secondReplyPage.body.items[0].id);

        const deleteLinkedCategory = await request(app)
            .delete(`/api/categories/${categoryId}`)
            .set('Authorization', `Bearer ${admin.token}`);
        assert.equal(deleteLinkedCategory.status, 409);

        const deleteThread = await request(app)
            .delete(`/api/threads/${threadId}`)
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(deleteThread.status, 200);

        const deleteCategory = await request(app)
            .delete(`/api/categories/${categoryId}`)
            .set('Authorization', `Bearer ${admin.token}`);
        assert.equal(deleteCategory.status, 200, JSON.stringify(deleteCategory.body));

        const deletedCategory = await prisma.category.findUnique({ where: { id: categoryId } });
        assert.equal(deletedCategory, null);

        // ------------------------------------------------------------
        // Administração de usuários
        // ------------------------------------------------------------
        const listUsers = await request(app)
            .get('/api/users')
            .set('Authorization', `Bearer ${admin.token}`);
        assert.equal(listUsers.status, 200);
        assert.ok(listUsers.body.some((item) => item.email === studentEmail));

        const blockStudent = await request(app)
            .put(`/api/users/${student.user.id}`)
            .set('Authorization', `Bearer ${admin.token}`)
            .send({ isBlocked: true });
        assert.equal(blockStudent.status, 200, JSON.stringify(blockStudent.body));
        assert.equal(blockStudent.body.user.isBlocked, true);

        const blockedSession = await request(app)
            .get('/api/auth/me')
            .set('Authorization', `Bearer ${student.token}`);
        assert.equal(blockedSession.status, 403);

        const unblockStudent = await request(app)
            .put(`/api/users/${student.user.id}`)
            .set('Authorization', `Bearer ${admin.token}`)
            .send({ isBlocked: false });
        assert.equal(unblockStudent.status, 200);

        const updateStudent = await request(app)
            .put(`/api/users/${student.user.id}`)
            .set('Authorization', `Bearer ${admin.token}`)
            .send({ name: 'Aluno E2E Atualizado' });
        assert.equal(updateStudent.status, 200);
        assert.equal(updateStudent.body.user.name, 'Aluno E2E Atualizado');

        const createUser = await request(app)
            .post('/api/users')
            .set('Authorization', `Bearer ${admin.token}`)
            .send({
                name: 'Usuário Extra E2E',
                username: `extra-${suffix.slice(-8)}`,
                email: extraUserEmail,
                password,
                role: 'STUDENT',
            });
        assert.equal(createUser.status, 201, JSON.stringify(createUser.body));

        const deleteUser = await request(app)
            .delete(`/api/users/${createUser.body.user.id}`)
            .set('Authorization', `Bearer ${admin.token}`);
        assert.equal(deleteUser.status, 200);

        const selfDelete = await request(app)
            .delete(`/api/users/${admin.user.id}`)
            .set('Authorization', `Bearer ${admin.token}`);
        assert.equal(selfDelete.status, 400);

        // ------------------------------------------------------------
        // Tratamento de 4xx e rota inexistente
        // ------------------------------------------------------------
        const notFound = await request(app).get('/api/rota-inexistente');
        assert.equal(notFound.status, 404);
        assert.equal(notFound.body.success, false);

        const malformedJson = await request(app)
            .post('/api/auth/login')
            .set('Content-Type', 'application/json')
            .send('{');
        assert.equal(malformedJson.status, 400);
        assert.equal(malformedJson.body.success, false);
    } finally {
        await prisma.category.deleteMany({ where: { id: { in: createdCategoryIds } } });
        await prisma.thread.deleteMany({ where: { title: { contains: `E2E ${suffix}` } } });
        await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
        await prisma.$disconnect();
    }
});

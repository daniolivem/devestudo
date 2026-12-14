import test from 'node:test';
import assert from 'node:assert/strict';

import { validateGroupMembershipInput, validateMentorshipRating, validateMentorshipRequest, validateCategoryName } from '../src/services/feature-checks.service.js';

test('group membership validation rejects duplicate joins', () => {
  assert.throws(() => validateGroupMembershipInput({ userId: 'u1', groupId: 'g1', existingMemberships: [{ userId: 'u1', groupId: 'g1', status: 'APPROVED' }] }), /já está/);
});

test('mentorship rating validation enforces 1-5 range', () => {
  assert.throws(() => validateMentorshipRating({ rating: 0, comment: 'ok' }), /1 a 5/);
});

test('mentorship request requires message and valid contact email', () => {
  assert.throws(() => validateMentorshipRequest({ message: '', email: '' }), /mensagem.*obrigatória/i);
  assert.throws(() => validateMentorshipRequest({ message: 'Gostaria de aprender React', email: 'email-invalido' }), /e-mail.*válido/i);
  assert.deepEqual(
    validateMentorshipRequest({ message: ' Gostaria de aprender React ', email: ' aluno@email.com ' }),
    { message: 'Gostaria de aprender React', email: 'aluno@email.com' }
  );
});

test('category validation requires naming', () => {
  assert.throws(() => validateCategoryName({ name: '   ' }), /nome/);
});

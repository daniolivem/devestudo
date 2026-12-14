import { describe, it, expect } from 'vitest';
import { normalizeGroup } from '../groupService';
import { normalizeMentor, normalizeMentorship } from '../mentorshipService';
import { normalizeUser } from '../userService';
import { normalizeTopic, normalizeReply } from '../forumService';

describe('normalizeGroup', () => {
  it('conta apenas membros aprovados e mantém os dados de exibição', () => {
    const group = normalizeGroup({
      id: 'g1',
      name: 'Estudos React',
      technology: 'React',
      level: 'Iniciante',
      availability: 'Seg-Sex noite',
      members: [
        { id: 'm1', status: 'APPROVED' },
        { id: 'm2', status: 'PENDING' },
      ],
    });

    expect(group.title).toBe('Estudos React');
    expect(group.membersCount).toBe(1);
    expect(group.pendingRequests).toHaveLength(1);
    expect(group.tags).toEqual(['React', 'Iniciante']);
    expect(group.time).toBe('Seg-Sex noite');
  });

  it('usa valores padrão quando o payload vem vazio', () => {
    const group = normalizeGroup();

    expect(group.title).toBe('');
    expect(group.members).toEqual([]);
    expect(group.status).toBe('ACTIVE');
  });
});

describe('normalizeMentor', () => {
  it('converte avaliação textual e preserva tecnologias', () => {
    const mentor = normalizeMentor({
      id: 'm1',
      name: 'Ana',
      rating: '4.5',
      mentorTechnologies: ['React'],
      photo: 'https://example.com/ana.jpg',
      socialNetwork: 'https://linkedin.com/in/ana',
    });

    expect(mentor.rating).toBe(4.5);
    expect(mentor.hasRating).toBe(true);
    expect(mentor.tags).toEqual(['React']);
    expect(mentor.photo).toBe('https://example.com/ana.jpg');
    expect(mentor.contactMethod).toBe('A combinar');
    expect(mentor.githubUrl).toBe('');
    expect(mentor.linkedinUrl).toBe('https://linkedin.com/in/ana');
  });
});

describe('normalizeMentorship', () => {
  it('resolve o status e a permissão de avaliação', () => {
    const mentorship = normalizeMentorship({
      id: 'me1',
      status: 'COMPLETED',
      message: 'Quero aprender React',
      email: 'aluno@email.com',
      mentor: { name: 'Ana', photo: 'https://example.com/ana.jpg' },
      student: { name: 'Bia', photo: 'https://example.com/bia.jpg' },
    });

    expect(mentorship.statusInfo.label).toBe('Concluída');
    expect(mentorship.canEvaluate).toBe(true);
    expect(mentorship.message).toBe('Quero aprender React');
    expect(mentorship.contactEmail).toBe('aluno@email.com');
    expect(mentorship.mentorPhoto).toBe('https://example.com/ana.jpg');
    expect(mentorship.studentPhoto).toBe('https://example.com/bia.jpg');
  });

  it('não permite avaliar antes da conclusão e normaliza mensagens não lidas', () => {
    const mentorship = normalizeMentorship({
      status: 'APPROVED',
      mentorUnreadCount: 2,
      studentUnreadCount: 1,
    });

    expect(mentorship.canEvaluate).toBe(false);
    expect(mentorship.mentorUnreadCount).toBe(2);
    expect(mentorship.studentUnreadCount).toBe(1);
  });
});

describe('normalizeUser', () => {
  it('deriva o status a partir de isBlocked', () => {
    expect(normalizeUser({ id: 'u1', isBlocked: true, photo: 'https://example.com/user.jpg' })).toMatchObject({
      status: 'Bloqueado',
      photo: 'https://example.com/user.jpg',
    });
    expect(normalizeUser({ id: 'u2' }).status).toBe('Ativo');
  });
});

describe('normalizeTopic / normalizeReply', () => {
  it('normaliza tags em objeto e contadores alternativos', () => {
    const topic = normalizeTopic({
      id: 't1',
      tags: [{ name: 'React' }, 'Node.js', ''],
      _count: { replies: 3 },
      votesCount: 7,
    });

    expect(topic.tags).toEqual(['React', 'Node.js']);
    expect(topic.repliesCount).toBe(3);
    expect(topic.votes).toBe(7);
  });

  it('normaliza a contagem de votos da resposta', () => {
    expect(normalizeReply({ id: 'r1', votesCount: 2 }).votes).toBe(2);
  });
});

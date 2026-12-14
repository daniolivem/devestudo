import api from './api';

export const mentorshipStatus = {
  REQUESTED: {
    label: 'Solicitada',
    description: 'Aguardando aprovação do mentor.',
  },
  APPROVED: {
    label: 'Aprovada',
    description: 'O mentor aprovou sua solicitação. Combine os detalhes pelo canal informado.',
  },
  COMPLETED: {
    label: 'Concluída',
    description: 'Mentoria finalizada. O aluno pode deixar uma avaliação.',
  },
  CANCELLED: {
    label: 'Cancelada',
    description: 'Solicitação cancelada ou recusada.',
  },
};

export const TECHNOLOGIES = [
  'Python',
  'JavaScript',
  'React',
  'Node.js',
  'Java',
  'Spring Boot',
  'SQL',
  'HTML/CSS',
  'TypeScript',
  'Docker',
  'AWS',
  'Git',
];

export function normalizeMentor(mentor = {}) {
  const tags = Array.isArray(mentor.mentorTechnologies) ? mentor.mentorTechnologies : [];
  const rating = Number.isFinite(Number(mentor.rating)) ? Number(mentor.rating) : null;
  const legacySocialUrl = mentor.socialNetwork || '';
  const legacyLinkedInUrl = /(^|\/\/)([^/]+\.)?linkedin\.com\//i.test(legacySocialUrl);
  const githubUrl = mentor.githubUrl || (legacyLinkedInUrl ? '' : legacySocialUrl);
  const linkedinUrl = mentor.linkedinUrl || (legacyLinkedInUrl ? legacySocialUrl : '');

  return {
    id: mentor.id,
    name: mentor.name || 'Mentor',
    username: mentor.username || '',
    email: mentor.email || '',
    role: mentor.role === 'MENTOR' ? 'Mentor' : mentor.role || 'Mentor',
    tags,
    rating,
    hasRating: rating !== null && rating > 0,
    sessions: Number(mentor.sessions) || 0,
    evaluations: Number(mentor.evaluations) || 0,
    availability: mentor.availability || 'A combinar',
    contactMethod: mentor.contactMethod || 'A combinar',
    calendlyUrl: mentor.calendlyUrl || '',
    githubUrl,
    linkedinUrl,
    format: 'Sessão individual',
    instructions: 'Envie sua principal dúvida e links do projeto antes da conversa.',
    photo: mentor.photo || '',
    knowledgeLevel: mentor.knowledgeLevel || '',
  };
}

export function normalizeMentorship(mentorship = {}) {
  return {
    id: mentorship.id,
    status: mentorship.status,
    rating: mentorship.rating ?? null,
    comment: mentorship.comment || '',
    message: mentorship.message || '',
    mentorId: mentorship.mentorId,
    studentId: mentorship.studentId,
    mentorName: mentorship.mentor?.name || 'Mentor',
    mentorUsername: mentorship.mentor?.username || '',
    mentorPhoto: mentorship.mentor?.photo || '',
    studentName: mentorship.student?.name || 'Aluno',
    studentUsername: mentorship.student?.username || '',
    studentPhoto: mentorship.student?.photo || '',
    mentorEmail: mentorship.mentor?.email || '',
    studentEmail: mentorship.student?.email || '',
    contactEmail: mentorship.email || mentorship.student?.email || '',
    accessUrl: mentorship.accessUrl || '',
    createdAt: mentorship.createdAt,
    statusInfo: mentorshipStatus[mentorship.status] || mentorshipStatus.REQUESTED,
    canEvaluate: mentorship.status === 'COMPLETED' && !Number.isInteger(mentorship.rating),
    wasEvaluated: Number.isInteger(mentorship.rating),
    mentorUnreadCount: Number(mentorship.mentorUnreadCount) || 0,
    studentUnreadCount: Number(mentorship.studentUnreadCount) || 0,
  };
}

export const listMentors = async (technology) => {
  const { data } = await api.get('/mentors', {
    params: technology ? { technology } : undefined,
  });
  return (Array.isArray(data) ? data : []).map(normalizeMentor);
};

export const listMentorships = async () => {
  const { data } = await api.get('/mentorships');
  return (Array.isArray(data) ? data : []).map(normalizeMentorship);
};

export const createMentorship = async ({ mentorId, message, email }) =>
  (await api.post('/mentorships', { mentorId, message, email })).data;

export const updateMentorshipStatus = async (mentorshipId, status) =>
  (await api.patch(`/mentorships/${mentorshipId}/status`, { status })).data;

export const listMentorshipMessages = async (mentorshipId) => {
  const { data } = await api.get(`/mentorships/${mentorshipId}/messages`);
  return {
    ...data,
    messages: Array.isArray(data.messages) ? data.messages : [],
  };
};

export const sendMentorshipMessage = async (mentorshipId, content) =>
  (await api.post(`/mentorships/${mentorshipId}/messages`, { content })).data;

// Rota de compatibilidade da Sprint 4: POST /mentorias/avaliar
export const evaluateMentorship = async (mentorshipId, { rating, comment }) =>
  (await api.post('/mentorias/avaliar', { mentorshipId, rating, comment })).data;

export { getErrorMessage } from './errors';

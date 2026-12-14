import api from './api';

export const forumTags = [
  'Python', 'React', 'Java', 'JavaScript', 'Node.js', 'TypeScript', 'Angular', 'Vue',
  'PHP', 'Ruby', 'Go', 'Rust', 'PostgreSQL', 'Django',
];

const dataOf = (response) => response.data;

export const normalizeTag = (tag) => (typeof tag === 'string' ? tag : tag?.name || '');

/** Garante o contrato esperado pelas telas mesmo se a API mudar o envelope. */
export function normalizeTopic(topic = {}) {
  return {
    ...topic,
    tags: Array.isArray(topic.tags) ? topic.tags.map(normalizeTag).filter(Boolean) : [],
    repliesCount: topic.repliesCount ?? topic._count?.replies ?? 0,
    votes: topic.votes ?? topic.votesCount ?? 0,
  };
}

export function normalizeReply(reply = {}) {
  return {
    ...reply,
    votes: reply.votes ?? reply.votesCount ?? 0,
  };
}

function normalizeTopicList(payload) {
  if (Array.isArray(payload)) {
    return { items: payload.map(normalizeTopic), total: payload.length };
  }

  const source = payload?.items ?? payload?.threads ?? payload?.data ?? [];
  const items = Array.isArray(source) ? source.map(normalizeTopic) : [];

  return {
    ...payload,
    items,
    total: payload?.total ?? payload?.pagination?.total ?? items.length,
  };
}

export const listForumTags = async () => (await api.get('/categories')).data.map(normalizeTag).filter(Boolean);

export const listTopics = async (params = {}, signal) =>
  normalizeTopicList(dataOf(await api.get('/threads', { params, signal })));

export const listReplies = async (threadId, params = {}) => {
  const payload = dataOf(await api.get(`/threads/${threadId}/replies`, { params }));
  const source = payload?.items ?? payload?.replies ?? [];
  const items = Array.isArray(source) ? source.map(normalizeReply) : [];

  return {
    ...payload,
    items,
    total: payload?.total ?? items.length,
    totalPages: payload?.totalPages ?? 1,
  };
};

export const getTopicDetails = async (id) => {
  const topic = normalizeTopic(dataOf(await api.get(`/threads/${id}`)));
  return {
    ...topic,
    replies: Array.isArray(topic.replies) ? topic.replies.map(normalizeReply) : [],
  };
};

export const createTopic = async (payload) => normalizeTopic(dataOf(await api.post('/threads', payload)));
export const updateTopic = async (id, payload) => normalizeTopic(dataOf(await api.patch(`/threads/${id}`, payload)));
export const deleteTopic = async (id) => dataOf(await api.delete(`/threads/${id}`));
export const createReply = async (threadId, content) => normalizeReply(dataOf(await api.post(`/threads/${threadId}/replies`, { content })));
export const deleteReply = async (id) => dataOf(await api.delete(`/replies/${id}`));
export const voteOnThread = async (id) => dataOf(await api.put(`/threads/${id}/vote`));
export const removeThreadVote = async (id) => dataOf(await api.delete(`/threads/${id}/vote`));
export const voteOnReply = async (id) => dataOf(await api.put(`/replies/${id}/vote`));
export const removeReplyVote = async (id) => dataOf(await api.delete(`/replies/${id}/vote`));

export { getErrorMessage } from './errors';

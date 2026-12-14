import { describe, it, expect } from 'vitest';
import MockAdapter from 'axios-mock-adapter';
import api from '../api';
import { listTopics, listReplies, getTopicDetails } from '../forumService';

describe('forumService', () => {
  it('normaliza a listagem mesmo com envelopes diferentes', async () => {
    const mock = new MockAdapter(api);
    mock.onGet('/threads').reply(200, {
      threads: [{ id: 't1', title: 'Hooks', tags: [{ name: 'React' }], _count: { replies: 2 } }],
      total: 1,
    });

    const result = await listTopics();

    expect(result.items).toHaveLength(1);
    expect(result.items[0].tags).toEqual(['React']);
    expect(result.items[0].repliesCount).toBe(2);
    expect(result.total).toBe(1);
    mock.restore();
  });

  it('normaliza o detalhe e as respostas do tópico', async () => {
    const mock = new MockAdapter(api);
    mock.onGet('/threads/t1').reply(200, {
      id: 't1',
      tags: ['Node.js'],
      replies: [{ id: 'r1', votesCount: 4 }],
    });

    const topic = await getTopicDetails('t1');

    expect(topic.tags).toEqual(['Node.js']);
    expect(topic.replies[0].votes).toBe(4);
    mock.restore();
  });

  it('normaliza uma página de respostas', async () => {
    const mock = new MockAdapter(api);
    mock.onGet('/threads/t1/replies').reply(200, {
      items: [{ id: 'r1', votesCount: 2 }],
      total: 25,
      page: 2,
      limit: 20,
      totalPages: 2,
    });

    const result = await listReplies('t1', { page: 2, limit: 20 });

    expect(result.items[0].votes).toBe(2);
    expect(result.total).toBe(25);
    expect(result.totalPages).toBe(2);
    mock.restore();
  });
});

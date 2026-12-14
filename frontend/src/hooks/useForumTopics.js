import { useCallback, useEffect, useRef, useState } from 'react';
import * as forum from '../services/forumService';

export function useForumTopics({ search = '', tag = '', sort = 'recent', resolved = '', activity = '', page = 1, limit = 20 } = {}) {
  const [topics, setTopics] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestController = useRef(null);

  const refresh = useCallback(async () => {
    requestController.current?.abort();
    const controller = new AbortController();
    requestController.current = controller;
    setLoading(true);
    setError('');
    try {
      const result = await forum.listTopics({
        search: search || undefined,
        tag: tag || undefined,
        sort,
        resolved: resolved || undefined,
        activity: activity || undefined,
        page,
        limit,
      }, controller.signal);
      if (controller.signal.aborted) return;
      setTopics(result.items ?? []);
      setTotal(result.total ?? result.items?.length ?? 0);
    } catch (err) {
      if (!controller.signal.aborted) setError(forum.getErrorMessage(err));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [search, tag, sort, resolved, activity, page, limit]);

  useEffect(() => {
    const request = window.setTimeout(() => { refresh(); }, 0);
    return () => {
      window.clearTimeout(request);
      requestController.current?.abort();
    };
  }, [refresh]);

  async function createTopic(payload) { const created = await forum.createTopic(payload); await refresh(); return created; }
  async function updateTopic(id, payload) { const updated = await forum.updateTopic(id, payload); await refresh(); return updated; }
  async function deleteTopic(id) { const result = await forum.deleteTopic(id); await refresh(); return result; }
  async function upvoteTopic(id) { const result = await forum.voteOnThread(id); await refresh(); return result; }

  return { topics, total, loading, error, refresh, createTopic, updateTopic, deleteTopic, upvoteTopic };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import Button from '../../components/ui/Button';
import BackButton from '../../components/ui/BackButton';
import Avatar from '../../components/ui/Avatar';
import Pagination from '../../components/ui/Pagination';
import ForumContent from '../../components/forum/ForumContent';
import ReplyCard from '../../components/forum/ReplyCard';
import VoteButton from '../../components/forum/VoteButton';
import ReportButton from '../../components/ui/ReportButton';
import { formatLastInteraction } from '../../utils/forum';
import * as forum from '../../services/forumService';
import { useAuthSession } from '../../hooks/useAuthSession';

const REPLIES_PER_PAGE = 20;
const hoursSince = (date) => Math.max(0, Math.floor((Date.now() - new Date(date || Date.now()).getTime()) / 3600000));
const normalizeReply = (reply) => ({ ...reply, time: reply.createdAt, votes: reply.votes ?? 0 });
const displayTags = (tags) => (Array.isArray(tags) ? tags : []).map((tag) => typeof tag === 'string' ? tag : tag.name);

export default function Topic() {
  const { topicId: id } = useParams();
  const navigate = useNavigate();
  const { user: sessionUser, loading: sessionLoading } = useAuthSession();
  const isAdmin = sessionUser?.role === 'ADMIN';
  const [topic, setTopic] = useState(null);
  const [replies, setReplies] = useState([]);
  const [repliesPagination, setRepliesPagination] = useState({ topicId: id, page: 1 });
  const [repliesTotal, setRepliesTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadedTopicId, setLoadedTopicId] = useState(null);
  const [loadingReplies, setLoadingReplies] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [repliesError, setRepliesError] = useState('');
  const [tagsError, setTagsError] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [availableTags, setAvailableTags] = useState(forum.forumTags);
  const topicRequestId = useRef(0);
  const repliesRequestId = useRef(0);
  const loadedTopicIdRef = useRef(null);
  const repliesPage = repliesPagination.topicId === id ? repliesPagination.page : 1;

  function changeRepliesPage(page) {
    setRepliesPagination({ topicId: id, page });
  }

  const loadTopic = useCallback(async () => {
    const requestId = ++topicRequestId.current;
    setError('');

    try {
      const data = await forum.getTopicDetails(id);
      if (requestId !== topicRequestId.current) return;
      setTopic({
        ...data,
        tags: displayTags(data.tags),
        lastInteractionHours: hoursSince(data.lastInteractionAt || data.updatedAt || data.createdAt),
      });
      loadedTopicIdRef.current = id;
      setLoadedTopicId(id);
    } catch (err) {
      if (requestId === topicRequestId.current) {
        setError(forum.getErrorMessage(err));
        if (loadedTopicIdRef.current !== id) setTopic(null);
        loadedTopicIdRef.current = id;
        setLoadedTopicId(id);
      }
    } finally {
      if (requestId === topicRequestId.current) setLoading(false);
    }
  }, [id]);

  const loadReplies = useCallback(async (page) => {
    const requestId = ++repliesRequestId.current;
    setLoadingReplies(true);
    setRepliesError('');

    try {
      const result = await forum.listReplies(id, { page, limit: REPLIES_PER_PAGE });
      if (requestId !== repliesRequestId.current) return;
      setReplies(result.items.map(normalizeReply));
      setRepliesTotal(result.total);
    } catch (err) {
      if (requestId === repliesRequestId.current) setRepliesError(forum.getErrorMessage(err));
    } finally {
      if (requestId === repliesRequestId.current) setLoadingReplies(false);
    }
  }, [id]);

  useEffect(() => {
    const request = window.setTimeout(() => {
      loadTopic();
    }, 0);

    return () => {
      window.clearTimeout(request);
      topicRequestId.current += 1;
    };
  }, [loadTopic]);

  useEffect(() => {
    const request = window.setTimeout(() => loadReplies(repliesPage), 0);
    return () => {
      window.clearTimeout(request);
      repliesRequestId.current += 1;
    };
  }, [loadReplies, repliesPage]);

  useEffect(() => {
    let active = true;
    forum.listForumTags()
      .then((tags) => {
        if (active) {
          setAvailableTags(tags);
          setTagsError('');
        }
      })
      .catch((err) => {
        if (active) setTagsError(forum.getErrorMessage(err));
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleReply(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const content = String(new FormData(form).get('content') || '').trim();
    if (!content || busy) return;

    setBusy(true);
    setError('');
    try {
      await forum.createReply(id, content);
      form.reset();
      const lastPage = Math.max(1, Math.ceil((repliesTotal + 1) / REPLIES_PER_PAGE));
      if (lastPage === repliesPage) {
        await loadReplies(lastPage);
      } else {
        changeRepliesPage(lastPage);
      }
      await loadTopic();
    } catch (err) {
      setError(forum.getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdate(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload = {
      title: String(formData.get('title') || '').trim(),
      content: String(formData.get('content') || '').trim(),
      tags: formData.getAll('tags').map(String),
    };
    if (!payload.title || !payload.content || busy) return;

    setBusy(true);
    setError('');
    try {
      await forum.updateTopic(id, payload);
      setIsEditing(false);
      await loadTopic();
    } catch (err) {
      setError(forum.getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleResolved() {
    setBusy(true);
    setError('');
    try {
      await forum.updateTopic(id, { resolved: !topic.resolved });
      await loadTopic();
    } catch (err) {
      setError(forum.getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteTopic() {
    if (!window.confirm('Excluir este tópico? Esta ação também removerá suas respostas e votos.')) return;
    setBusy(true);
    setError('');
    try {
      await forum.deleteTopic(id);
      navigate('/forum', { replace: true });
    } catch (err) {
      setError(forum.getErrorMessage(err));
      setBusy(false);
    }
  }

  async function handleDeleteReply(reply) {
    if (!window.confirm('Excluir esta resposta?')) return;
    setBusy(true);
    setError('');
    try {
      await forum.deleteReply(reply.id);
      const nextTotal = Math.max(0, repliesTotal - 1);
      const lastPage = Math.max(1, Math.ceil(nextTotal / REPLIES_PER_PAGE));
      const targetPage = Math.min(repliesPage, lastPage);
      if (targetPage === repliesPage) {
        await loadReplies(targetPage);
      } else {
        changeRepliesPage(targetPage);
      }
      await loadTopic();
    } catch (err) {
      setError(forum.getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleVote(item, kind) {
    if (kind === 'thread' && item.userId === sessionUser.id && !item.hasVoted) return;

    try {
      const result = item.hasVoted
        ? kind === 'thread'
          ? await forum.removeThreadVote(item.id)
          : await forum.removeReplyVote(item.id)
        : kind === 'thread'
          ? await forum.voteOnThread(item.id)
          : await forum.voteOnReply(item.id);

      if (kind === 'thread') {
        setTopic((current) => ({ ...current, votes: result.votes, hasVoted: !item.hasVoted }));
      } else {
        setReplies((current) => current.map((reply) => (
          reply.id === item.id ? { ...reply, votes: result.votes, hasVoted: !item.hasVoted } : reply
        )));
      }
    } catch (err) {
      setError(forum.getErrorMessage(err));
    }
  }

  if (sessionLoading || loading || loadedTopicId !== id) {
    return <Layout className="forum-page"><p role="status" className="sr-only">Validando sessão e carregando tópico…</p></Layout>;
  }
  if (!sessionUser) return <Navigate to="/" replace />;
  if (!topic) {
    return (
      <Layout className="forum-page">
        <BackButton label="Voltar ao fórum" onClick={() => navigate('/forum')} />
        <p role="alert">{error || 'Tópico não encontrado.'}</p>
      </Layout>
    );
  }

  const canManageTopic = isAdmin || topic.userId === sessionUser.id;
  const canVoteOnTopic = topic.userId !== sessionUser.id || topic.hasVoted;
  const author = topic.user || topic.author;
  const authorName = author?.name || 'Usuário';

  return (
    <Layout className="forum-page">
      <header className="page-header topic-detail-header">
        <BackButton label="Voltar ao fórum" onClick={() => navigate('/forum')} />
      </header>
      {error && <p role="alert">{error}</p>}
      {repliesError && <p role="alert">{repliesError}</p>}
      {tagsError && <p role="alert">Não foi possível carregar as tecnologias: {tagsError}</p>}

      <article className="card topic-detail">
        <div className="topic-detail-title-row">
          <div className="topic-detail-title">
            <h1 className="page-title">{topic.title}</h1>
            {topic.resolved && <span className="forum-resolved-badge">Resolvido</span>}
          </div>
          {canManageTopic && (
            <div className="forum-admin-actions">
              <Button className="btn--small" disabled={busy} onClick={handleToggleResolved}>
                {topic.resolved ? 'Reabrir tópico' : 'Marcar como resolvido'}
              </Button>
              <Button className="btn--small" disabled={busy} onClick={() => setIsEditing(true)}>Editar</Button>
              <Button className="btn--small btn--danger" disabled={busy} onClick={handleDeleteTopic}>Excluir tópico</Button>
            </div>
          )}
          {topic.userId !== sessionUser.id && <ReportButton targetType="THREAD" targetId={topic.id} />}
        </div>
        <div className="topic-detail-info-row">
          <p className="topic-meta">
            <span className="user-name-with-avatar">
              <Avatar user={author} size="md" className="forum-avatar" />
              {author?.username
                ? <Link className="text-link" to={`/users/${encodeURIComponent(author.username)}`}>por {authorName}</Link>
                : <span>por {authorName}</span>}
            </span>
            <span>•</span>
            <span>Última interação {formatLastInteraction(topic.lastInteractionHours)}</span>
            <span>•</span>
            <span>{topic.repliesCount ?? repliesTotal} respostas</span>
          </p>
          {canVoteOnTopic && (
            <VoteButton
              count={topic.votes || 0}
              hasVoted={topic.hasVoted}
              label="Votar no tópico"
              inline
              onClick={() => handleVote(topic, 'thread')}
            />
          )}
        </div>
        {topic.tags.length > 0 && (
          <div className="chip-list topic-detail-tags">
            {topic.tags.map((tag) => <span className="chip" key={tag}>{tag}</span>)}
          </div>
        )}
        <ForumContent className="topic-detail-content">{topic.content}</ForumContent>
      </article>

      {canManageTopic && isEditing && (
        <section className="card reply-form-card">
          <h2>Editar tópico</h2>
          <form className="modal-form" onSubmit={handleUpdate}>
            <div className="input-group">
              <label htmlFor="edit-topic-title">Título</label>
              <input id="edit-topic-title" name="title" defaultValue={topic.title} maxLength={100} required />
            </div>
            <div className="input-group">
              <label htmlFor="edit-topic-content">Conteúdo</label>
              <textarea id="edit-topic-content" name="content" defaultValue={topic.content} rows="6" maxLength={2000} required />
              <span className="mini-meta">Para inserir código, envolva-o entre três crases (```).</span>
            </div>
            <fieldset className="tag-fieldset">
              <legend>Tecnologias</legend>
              <div className="tag-options">
                {availableTags.map((tag) => (
                  <label className="tag-option" key={tag}>
                    <input type="checkbox" name="tags" value={tag} defaultChecked={topic.tags.includes(tag)} />
                    <span>{tag}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="modal-actions">
              <Button onClick={() => setIsEditing(false)}>Cancelar</Button>
              <Button className="btn--primary" type="submit" disabled={busy}>Salvar alterações</Button>
            </div>
          </form>
        </section>
      )}

      <section className="topic-replies-section">
        <h2>Respostas ({topic.repliesCount ?? repliesTotal})</h2>
        {loadingReplies ? (
          <p role="status">Carregando respostas…</p>
        ) : replies.length === 0 ? (
          <p>Ainda não há respostas.</p>
        ) : (
          <div className="stack">
            {replies.map((reply) => (
              <ReplyCard
                key={reply.id}
                reply={reply}
                isAdmin={isAdmin || reply.userId === sessionUser.id}
                canReport={reply.userId !== sessionUser.id}
                onDelete={() => handleDeleteReply(reply)}
                onUpvote={() => handleVote(reply, 'reply')}
              />
            ))}
          </div>
        )}
        <Pagination
          currentPage={repliesPage}
          totalItems={repliesTotal}
          itemsPerPage={REPLIES_PER_PAGE}
          itemLabel="respostas"
          onPageChange={changeRepliesPage}
        />
      </section>

      <section className="card reply-form-card">
        <h2>Adicionar resposta</h2>
        <form className="modal-form" onSubmit={handleReply}>
          <div className="input-group">
            <label htmlFor="new-reply-content">Resposta</label>
            <textarea
              id="new-reply-content"
              name="content"
              placeholder="Escreva sua contribuição. Use ``` para inserir um bloco de código."
              rows="5"
              required
              disabled={busy}
            />
          </div>
          <div className="modal-actions">
            <Button className="btn--primary" type="submit" disabled={busy}>Responder</Button>
          </div>
        </form>
      </section>
    </Layout>
  );
}

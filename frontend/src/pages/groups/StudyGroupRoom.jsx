import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import Layout from "../../components/layout/Layout";
import Avatar from "../../components/ui/Avatar";
import Button from "../../components/ui/Button";
import { useAuthSession } from "../../hooks/useAuthSession";
import * as groupService from "../../services/groupService";

function UserIdentity({ user, prefix = "" }) {
  const name = user?.name || "Usuário";
  const identity = user?.username ? (
    <Link className="text-link" to={`/users/${encodeURIComponent(user.username)}`}>
      {prefix}{name}
    </Link>
  ) : (
    <span>{prefix}{name}</span>
  );

  return (
    <span className="user-name-with-avatar">
      <Avatar user={user} size="sm" />
      {identity}
    </span>
  );
}

function formatPostDate(date) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

export default function StudyGroupRoom() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { user, loading: sessionLoading } = useAuthSession();
  const [group, setGroup] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [postType, setPostType] = useState("DISCUSSION");
  const [error, setError] = useState("");

  const refreshPosts = useCallback(async () => {
    const result = await groupService.listGroupPosts(groupId);
    setPosts(result.posts || []);
  }, [groupId]);

  const loadRoom = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { group: details } = await groupService.getGroupDetails(groupId);
      setGroup(groupService.normalizeGroup(details));
      await refreshPosts();
    } catch (requestError) {
      setError(groupService.getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [groupId, refreshPosts]);

  useEffect(() => {
    const request = window.setTimeout(() => {
      loadRoom();
    }, 0);

    return () => window.clearTimeout(request);
  }, [loadRoom]);

  const canManage = user?.role === "ADMIN"
    || (user?.role === "MENTOR" && group?.creatorId === user?.id);
  const isApprovedMember = group?.members?.some((member) => member.userId === user?.id);
  const canParticipate = canManage || isApprovedMember;
  const isClosed = group?.status === "CLOSED";
  const orderedPosts = useMemo(
    () => [
      ...posts.filter((post) => post.type === "ANNOUNCEMENT"),
      ...posts.filter((post) => post.type !== "ANNOUNCEMENT"),
    ],
    [posts],
  );

  async function handleCreatePost(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      type: canManage ? postType : "DISCUSSION",
      title: String(data.get("title") || "").trim(),
      content: String(data.get("content") || "").trim(),
    };

    if (!payload.title || !payload.content) return;

    setBusy(true);
    setError("");
    try {
      await groupService.createGroupPost(groupId, payload);
      form.reset();
      setPostType("DISCUSSION");
      await refreshPosts();
    } catch (requestError) {
      setError(groupService.getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function handleReply(event, postId) {
    event.preventDefault();
    const form = event.currentTarget;
    const content = String(new FormData(form).get("content") || "").trim();
    if (!content) return;

    setBusy(true);
    setError("");
    try {
      await groupService.createGroupPostReply(groupId, postId, { content });
      form.reset();
      await refreshPosts();
    } catch (requestError) {
      setError(groupService.getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function handleDeletePost(post) {
    if (!window.confirm(`Excluir a publicação "${post.title}"?`)) return;

    setBusy(true);
    setError("");
    try {
      await groupService.deleteGroupPost(groupId, post.id);
      await refreshPosts();
    } catch (requestError) {
      setError(groupService.getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteReply(post, reply) {
    if (!window.confirm("Excluir esta resposta?")) return;

    setBusy(true);
    setError("");
    try {
      await groupService.deleteGroupPostReply(groupId, post.id, reply.id);
      await refreshPosts();
    } catch (requestError) {
      setError(groupService.getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  if (sessionLoading || loading) {
    return <Layout><p role="status">Carregando sala de estudo…</p></Layout>;
  }
  if (!user) return <Navigate to="/" replace />;

  const canReadRoom = canParticipate || !group;
  const creator = group?.creator;

  return (
    <Layout>
      <header className="page-header study-room-header">
        <Button
          className="study-room-back-button"
          onClick={() => navigate("/groups")}
          aria-label="Voltar aos grupos"
          title="Voltar aos grupos"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
          </svg>
        </Button>
        {group && (
          <div className="study-room-title">
            <div>
              <p className="eyebrow">Grupo de estudo</p>
              <h1 className="page-title">{group.title}</h1>
              <p className="page-subtitle">{group.description || "Espaço de estudo e troca de conhecimento."}</p>
            </div>
            {creator && <UserIdentity user={creator} prefix="Mentor: " />}
          </div>
        )}
      </header>

      {error && <p role="alert" className="study-room-error">{error}</p>}

      {group && (
        <section className="card study-room-info">
          <div className="chip-list">
            {group.technology && <span className="chip">{group.technology}</span>}
            {group.level && <span className="chip">{group.level}</span>}
            {group.availability && <span className="chip">{group.availability}</span>}
            {isClosed && <span className="status-badge">Grupo encerrado</span>}
          </div>
          {group.materialsUrl && (
            <a className="btn btn--small" href={group.materialsUrl} target="_blank" rel="noreferrer">
              Abrir materiais de estudo
            </a>
          )}
        </section>
      )}

      {group && canReadRoom && (
        <>
          {canParticipate && !isClosed && (
            <section className="card study-post-composer">
              <h2>Compartilhe com o grupo</h2>
              <form className="study-post-form" onSubmit={handleCreatePost}>
                {canManage && (
                  <div className="input-group">
                    <label htmlFor="group-post-type">Tipo de publicação</label>
                    <select
                      id="group-post-type"
                      value={postType}
                      onChange={(event) => setPostType(event.target.value)}
                    >
                      <option value="DISCUSSION">Discussão</option>
                      <option value="ANNOUNCEMENT">Aviso do mentor</option>
                    </select>
                  </div>
                )}
                <div className="input-group">
                  <label htmlFor="group-post-title">Título</label>
                  <input id="group-post-title" name="title" maxLength={100} required />
                </div>
                <div className="input-group">
                  <label htmlFor="group-post-content">Mensagem</label>
                  <textarea
                    id="group-post-content"
                    name="content"
                    rows={4}
                    maxLength={2000}
                    placeholder="Compartilhe um aviso, uma dúvida ou uma ideia para o grupo..."
                    required
                  />
                </div>
                <Button className="btn--primary" type="submit" disabled={busy}>
                  Publicar
                </Button>
              </form>
            </section>
          )}

          <section className="study-posts-section" aria-label="Mural e discussões">
            <div className="study-posts-heading">
              <div>
                <h2>Mural do grupo</h2>
                <p className="page-subtitle">Avisos do mentor e discussões dos participantes.</p>
              </div>
              <span className="mini-meta">{posts.length} publicações</span>
            </div>

            {orderedPosts.length === 0 ? (
              <div className="card study-post-empty">
                <h3>O mural está vazio</h3>
                <p>As publicações e dúvidas do grupo aparecerão aqui.</p>
              </div>
            ) : (
              <div className="study-post-list">
                {orderedPosts.map((post) => {
                  const canDeletePost = canManage || post.authorId === user.id;
                  return (
                    <article className="card study-post-card" key={post.id}>
                      <div className="study-post-heading">
                        <div>
                          <span className={`study-post-kind ${post.type === "ANNOUNCEMENT" ? "study-post-kind--announcement" : ""}`}>
                            {post.type === "ANNOUNCEMENT" ? "Aviso do mentor" : "Discussão"}
                          </span>
                          <h3>{post.title}</h3>
                        </div>
                        {canDeletePost && (
                          <Button
                            className="btn--small"
                            onClick={() => handleDeletePost(post)}
                            disabled={busy}
                          >
                            Excluir
                          </Button>
                        )}
                      </div>
                      <div className="study-post-meta">
                        <UserIdentity user={post.author} />
                        <time dateTime={post.createdAt}>{formatPostDate(post.createdAt)}</time>
                      </div>
                      <p className="study-post-content">{post.content}</p>

                      <section className="study-post-replies" aria-label={`Respostas para ${post.title}`}>
                        <h4>Respostas ({post.replies.length})</h4>
                        {post.replies.map((reply) => (
                          <div className="study-post-reply" key={reply.id}>
                            <div className="study-post-meta">
                              <UserIdentity user={reply.author} />
                              <time dateTime={reply.createdAt}>{formatPostDate(reply.createdAt)}</time>
                              {(canManage || reply.authorId === user.id) && (
                                <Button
                                  className="btn--small"
                                  onClick={() => handleDeleteReply(post, reply)}
                                  disabled={busy}
                                >
                                  Excluir
                                </Button>
                              )}
                            </div>
                            <p>{reply.content}</p>
                          </div>
                        ))}
                        {canParticipate && !isClosed && (
                          <form className="study-reply-form" onSubmit={(event) => handleReply(event, post.id)}>
                            <label className="sr-only" htmlFor={`reply-${post.id}`}>Escreva uma resposta</label>
                            <textarea
                              id={`reply-${post.id}`}
                              name="content"
                              rows={2}
                              maxLength={2000}
                              placeholder="Escreva uma resposta..."
                              required
                            />
                            <Button className="btn--small btn--primary" type="submit" disabled={busy}>
                              Responder
                            </Button>
                          </form>
                        )}
                      </section>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </Layout>
  );
}

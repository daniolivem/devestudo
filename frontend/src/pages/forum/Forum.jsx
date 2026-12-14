import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import Button from '../../components/ui/Button';
import Pagination from '../../components/ui/Pagination';
import TopicCard from '../../components/forum/TopicCard';
import TopicFormModal from '../../components/forum/TopicFormModal';
import { useForumTopics } from '../../hooks/useForumTopics';
import { forumTags, getErrorMessage, listForumTags } from '../../services/forumService';
import { useAuthSession } from '../../hooks/useAuthSession';

const itemsPerPage = 20;
const displayTags = (tags) => (Array.isArray(tags) ? tags : []).map((tag) => typeof tag === 'string' ? tag : tag.name);
const interactionHours = (value) => Math.max(0, Math.floor((Date.now() - new Date(value || Date.now()).getTime()) / 3600000));

export default function Forum() {
  const navigate = useNavigate();
  const { user: sessionUser, loading: sessionLoading } = useAuthSession();
  const isAdmin = sessionUser?.role === 'ADMIN';
  const isMentor = sessionUser?.role === 'MENTOR';
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [tag, setTag] = useState('');
  const [sort, setSort] = useState('recent');
  const [resolved, setResolved] = useState(() => {
    const value = new URLSearchParams(window.location.search).get('resolved');
    return ['true', 'false'].includes(value) ? value : '';
  });
  const [activity, setActivity] = useState('');
  const [tags, setTags] = useState(forumTags);
  const [tagsError, setTagsError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [topicBeingEdited, setTopicBeingEdited] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const { topics, total, loading, error, createTopic, updateTopic, deleteTopic, upvoteTopic } = useForumTopics({
    search: debouncedSearch,
    tag,
    sort,
    resolved,
    activity,
    page: currentPage,
    limit: itemsPerPage,
  });
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;
    listForumTags()
      .then((result) => {
        if (active) {
          setTags(result);
          setTagsError('');
        }
      })
      .catch((err) => {
        if (active) setTagsError(getErrorMessage(err));
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  function openCreateModal() { setActionError(''); setIsModalOpen(true); }
  function openEditModal(topic) { setActionError(''); setTopicBeingEdited(topic); }
  async function handleCreate(payload) {
    setActionError('');
    try {
      const created = await createTopic(payload);
      setIsModalOpen(false);
      navigate(`/forum/${created.id}`);
    } catch (err) {
      setActionError(getErrorMessage(err));
      throw err;
    }
  }
  async function handleUpdate(payload) {
    setActionError('');
    try {
      await updateTopic(topicBeingEdited.id, payload);
      setTopicBeingEdited(null);
    } catch (err) {
      setActionError(getErrorMessage(err));
      throw err;
    }
  }
  async function handleDelete(id) {
    if (!window.confirm('Excluir este tópico? Esta ação também removerá suas respostas e votos.')) return;
    try { await deleteTopic(id); setCurrentPage((p) => Math.min(p, Math.max(1, Math.ceil((total - 1) / itemsPerPage)))); }
    catch (err) { setActionError(getErrorMessage(err)); }
  }
  function openTopic(topic) { navigate(`/forum/${topic.id}`); }

  if (sessionLoading) return <Layout className="forum-page"><p role="status" className="sr-only">Validando sessão…</p></Layout>;
  if (!sessionUser) return <Navigate to="/" replace />;

  return (
    <Layout className="forum-page">
      <header className="page-header forum-header">
        <div>
          <h1 className="page-title">{isAdmin ? 'Moderação de Fórum' : 'Fórum Temático'}</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Gerencie tópicos, conteúdos e respostas da comunidade'
              : isMentor
                ? 'Crie tópicos e participe das discussões da comunidade'
                : 'Compartilhe dúvidas e discussões com a comunidade'}
          </p>
        </div>
        <Button className="btn--primary" onClick={openCreateModal}>Criar novo fórum</Button>
      </header>

      <input
        className="field-input forum-search"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
          setCurrentPage(1);
        }}
        placeholder="Buscar por título ou palavra-chave..."
        aria-label="Buscar tópicos"
      />

      <div className="forum-controls">
        <div className="input-group">
          <label htmlFor="forum-sort">Ordenar por</label>
          <select
            id="forum-sort"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="recent">Mais recentes</option>
            <option value="oldest">Mais antigos</option>
            <option value="votes">Mais votados</option>
            <option value="replies">Mais respondidos</option>
          </select>
        </div>
        <div className="input-group">
          <label htmlFor="forum-resolved">Status</label>
          <select
            id="forum-resolved"
            value={resolved}
            onChange={(event) => {
              setResolved(event.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">Todos os tópicos</option>
            <option value="false">Em aberto</option>
            <option value="true">Resolvidos</option>
          </select>
        </div>
        <div className="input-group">
          <label htmlFor="forum-activity">Atividade</label>
          <select
            id="forum-activity"
            value={activity}
            onChange={(event) => {
              setActivity(event.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="">Qualquer período</option>
            <option value="7d">Últimos 7 dias</option>
            <option value="30d">Últimos 30 dias</option>
          </select>
        </div>
      </div>

      <div className="chip-list forum-tag-filter" aria-label="Filtrar por tecnologia">
        <Button
          className={`btn--small forum-filter-chip ${!tag ? 'is-active' : ''}`}
          aria-pressed={!tag}
          onClick={() => { setTag(''); setCurrentPage(1); }}
        >
          Todas
        </Button>
        {tags.map((item) => (
          <Button
            className={`btn--small forum-filter-chip ${tag === item ? 'is-active' : ''}`}
            aria-pressed={tag === item}
            key={item}
            onClick={() => {
              setTag(tag === item ? '' : item);
              setCurrentPage(1);
            }}
          >
            {item}
          </Button>
        ))}
      </div>

      {actionError && <p role="alert">{actionError}</p>}
      {error && <p role="alert">{error}</p>}
      {tagsError && <p role="alert">Não foi possível carregar as tecnologias: {tagsError}</p>}
      {loading ? (
        <p role="status">Carregando tópicos…</p>
      ) : topics.length === 0 ? (
        <p>Nenhum tópico encontrado.</p>
      ) : (
        <div className="stack">
          {topics.map((topic) => (
            <TopicCard
              key={topic.id}
              topic={{
                ...topic,
                currentUserId: sessionUser.id,
                tags: displayTags(topic.tags),
                lastInteractionHours: interactionHours(topic.lastInteractionAt || topic.updatedAt || topic.createdAt),
                repliesCount: topic.repliesCount ?? 0,
                canManage: topic.userId === sessionUser?.id,
              }}
              canVote={topic.userId !== sessionUser.id || topic.hasVoted}
              isAdmin={isAdmin}
              isMentor={isMentor}
              onOpen={openTopic}
              onEdit={openEditModal}
              onDelete={handleDelete}
              onUpvote={async (id) => {
                try {
                  await upvoteTopic(id);
                } catch (err) {
                  setActionError(getErrorMessage(err));
                }
              }}
            />
          ))}
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalItems={total}
        itemsPerPage={itemsPerPage}
        itemLabel="tópicos"
        onPageChange={setCurrentPage}
      />

      {isModalOpen && (
        <TopicFormModal
          title="Criar novo fórum"
          subtitle="Informe os dados iniciais do tópico"
          submitLabel="Criar fórum"
          tags={tags}
          error={actionError}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleCreate}
        />
      )}
      {topicBeingEdited && (
        <TopicFormModal
          title="Editar fórum"
          subtitle="Atualize título, conteúdo e tecnologias do tópico"
          submitLabel="Salvar alterações"
          tags={tags}
          error={actionError}
          initialTopic={{ ...topicBeingEdited, tags: displayTags(topicBeingEdited.tags) }}
          onClose={() => setTopicBeingEdited(null)}
          onSubmit={handleUpdate}
        />
      )}
    </Layout>
  );
}

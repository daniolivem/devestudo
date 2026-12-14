import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import Layout from "../../components/layout/Layout";
import Button from "../../components/ui/Button";
import Avatar from "../../components/ui/Avatar";
import Pagination from "../../components/ui/Pagination";
import MentorCard from "../../components/mentorship/MentorCard";
import MentorshipEvaluationModal from "../../components/mentorship/MentorshipEvaluationModal";
import MentorshipRequestModal from "../../components/mentorship/MentorshipRequestModal";
import MentorshipChatModal from "../../components/mentorship/MentorshipChatModal";
import StarRating from "../../components/mentorship/StarRating";
import { useAuthSession } from "../../hooks/useAuthSession";
import { useMentors } from "../../hooks/useMentors";
import { useMentorships } from "../../hooks/useMentorships";
import { mentorshipStatus, TECHNOLOGIES } from "../../services/mentorshipService";

const itemsPerPage = 4;
const mentorItemsPerPage = 5;

function formatDate(value) {
  if (!value) return "Data não informada";
  return new Date(value).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function StatusBadge({ status }) {
  const info = mentorshipStatus[status] || mentorshipStatus.REQUESTED;
  return <span className="status-badge">{info.label}</span>;
}

function MentorshipNotifications({ pendingRequests, unreadMessages }) {
  if (!pendingRequests && !unreadMessages) return null;

  const notices = [];
  if (pendingRequests) {
    notices.push(`${pendingRequests} solicitação${pendingRequests === 1 ? "" : "ões"} aguardando resposta`);
  }
  if (unreadMessages) {
    notices.push(`${unreadMessages} mensagem${unreadMessages === 1 ? "" : "s"} não lida${unreadMessages === 1 ? "" : "s"}`);
  }

  return (
    <p className="mentorship-notifications" role="status" aria-live="polite">
      {notices.join(" · ")}
    </p>
  );
}

function paginateItems(items, page, pageSize = itemsPerPage) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  return {
    currentPage,
    items: items.slice(startIndex, startIndex + pageSize),
  };
}

function MentorshipRow({ mentorship, perspective = "student", children }) {
  const info = mentorship.statusInfo || mentorshipStatus[mentorship.status] || mentorshipStatus.REQUESTED;
  const title = perspective === "mentor" ? mentorship.studentName : mentorship.mentorName;
  const titleUsername = perspective === "mentor" ? mentorship.studentUsername : mentorship.mentorUsername;
  const titlePhoto = perspective === "mentor" ? mentorship.studentPhoto : mentorship.mentorPhoto;
  const counterpartName = perspective === "mentor" ? mentorship.mentorName : mentorship.studentName;
  const counterpartUsername = perspective === "mentor" ? mentorship.mentorUsername : mentorship.studentUsername;
  const counterpartPhoto = perspective === "mentor" ? mentorship.mentorPhoto : mentorship.studentPhoto;
  const counterpartRole = perspective === "mentor" ? "Mentor:" : "Aluno:";
  const unreadMessages = perspective === "mentor"
    ? mentorship.mentorUnreadCount
    : mentorship.studentUnreadCount;

  return (
    <article className="mentorship-row">
      <div>
        <h3 className="user-name-with-avatar">
          <Link className="text-link user-name-with-avatar" to={`/users/${encodeURIComponent(titleUsername)}`}>
            <Avatar name={title} photo={titlePhoto} size="sm" />
            {title}
          </Link>
        </h3>
        <p className="mini-meta">
          <span className="user-name-with-avatar">
            {counterpartRole}{" "}
            <Link className="text-link user-name-with-avatar" to={`/users/${encodeURIComponent(counterpartUsername)}`}>
              <Avatar name={counterpartName} photo={counterpartPhoto} size="sm" />
              {counterpartName}
            </Link>
          </span>
          {" "}• Solicitada em {formatDate(mentorship.createdAt)}
        </p>
        {mentorship.message && <p className="mentorship-message">“{mentorship.message}”</p>}
        {perspective === "mentor" && mentorship.contactEmail && (
          <p className="mini-meta">E-mail para contato: {mentorship.contactEmail}</p>
        )}
        <p className="mentorship-message">
          {mentorship.wasEvaluated && mentorship.status === "COMPLETED"
            ? "Mentoria finalizada e avaliada."
            : info.description}
        </p>
        {mentorship.wasEvaluated && (
          <div className="mentor-rating-display">
            <StarRating value={mentorship.rating} readOnly />
            <strong>{mentorship.rating} / 5.0</strong>
            {mentorship.comment && <span className="mini-meta">— {mentorship.comment}</span>}
          </div>
        )}
      </div>
      <div className="mentorship-side">
        <StatusBadge status={mentorship.status} />
        {unreadMessages > 0 && (
          <span className="mentorship-unread-badge" aria-label={`${unreadMessages} mensagens não lidas`}>
            {unreadMessages} não lida{unreadMessages === 1 ? "" : "s"}
          </span>
        )}
        {children}
      </div>
    </article>
  );
}

function TechnologyFilter({ value, onChange, className = "" }) {
  return (
    <section className={`card filter-bar ${className}`.trim()} aria-label="Filtro de mentores">
      <div className="input-group">
        <label>Tecnologia</label>
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">Todas</option>
          {TECHNOLOGIES.map((technology) => (
            <option key={technology} value={technology}>
              {technology}
            </option>
          ))}
        </select>
      </div>
    </section>
  );
}

export default function Mentors() {
  const { user, loading: sessionLoading } = useAuthSession();
  const [technology, setTechnology] = useState("");
  const [availablePage, setAvailablePage] = useState(1);
  const [evaluatedPage, setEvaluatedPage] = useState(1);
  const [otherPage, setOtherPage] = useState(1);
  const [receivedPage, setReceivedPage] = useState(1);
  const { mentors, loading: mentorsLoading, error: mentorsError } = useMentors({ technology });
  const {
    mentorships,
    loading: mentorshipsLoading,
    error: mentorshipsError,
    actionLoading,
    actionError,
    successMessage,
    requestMentorship,
    evaluateMentorship,
    updateMentorshipStatus,
    refresh,
    clearMessages,
  } = useMentorships();
  const [selectedMentor, setSelectedMentor] = useState(null);
  const [evaluationMentorship, setEvaluationMentorship] = useState(null);
  const [chatMentorship, setChatMentorship] = useState(null);

  if (sessionLoading) return <Layout><p role="status">Validando sessão…</p></Layout>;
  if (!user) return <Navigate to="/" replace />;

  async function handleRequestMentorship(message, email) {
    try {
      await requestMentorship(selectedMentor.id, message, email);
      setSelectedMentor(null);
    } catch {
      // actionError já exibe a mensagem no modal.
    }
  }

  async function handleEvaluate({ rating, comment }) {
    try {
      await evaluateMentorship(evaluationMentorship.id, { rating, comment });
      setEvaluationMentorship(null);
    } catch {
      // actionError já exibe a mensagem no modal.
    }
  }

  async function handleStatus(mentorshipId, status) {
    try {
      await updateMentorshipStatus(mentorshipId, status);
    } catch {
      // actionError já exibe a mensagem.
    }
  }

  function handleConfirmedStatus(mentorship, status) {
    const prompts = {
      CANCELLED: "Cancelar esta mentoria? A conversa será bloqueada.",
      COMPLETED: "Concluir esta mentoria? O histórico da conversa será apagado e o aluno poderá avaliá-la.",
      APPROVED: "Aprovar esta solicitação de mentoria?",
    };

    if (window.confirm(prompts[status])) {
      return handleStatus(mentorship.id, status);
    }
  }

  function closeChat() {
    setChatMentorship(null);
    refresh({ silent: true });
  }

  function openEvaluation(mentorship) {
    clearMessages();
    setEvaluationMentorship(mentorship);
  }

  function openRequest(mentor) {
    clearMessages();
    setSelectedMentor(mentor);
  }

  const isAdmin = user.role === "ADMIN";
  const isMentor = user.role === "MENTOR";
  const receivedMentorships = mentorships.filter((mentorship) => mentorship.mentorId === user.id);
  const pagedReceivedMentorships = paginateItems(receivedMentorships, receivedPage, mentorItemsPerPage);
  const pendingRequests = (isMentor ? receivedMentorships : mentorships)
    .filter((mentorship) => mentorship.status === "REQUESTED").length;
  const unreadMessages = mentorships.reduce(
    (total, mentorship) => total + (isMentor ? mentorship.mentorUnreadCount : mentorship.studentUnreadCount),
    0,
  );
  const evaluatedMentorships = mentorships.filter((mentorship) => mentorship.wasEvaluated);
  const otherMentorships = mentorships.filter((mentorship) => !mentorship.wasEvaluated);
  const pagedMentors = paginateItems(mentors, availablePage);
  const pagedEvaluations = paginateItems(evaluatedMentorships, evaluatedPage);
  const pagedOtherMentorships = paginateItems(otherMentorships, otherPage);

  if (isAdmin) {
    return (
      <Layout>
        <header className="page-header mentors-admin-header">
          <div>
            <h1 className="page-title">Gestão de Mentoria</h1>
            <p className="page-subtitle">
              Mentores cadastrados na plataforma. Use a tela de usuários para alterar roles e bloquear contas.
            </p>
          </div>
          <Link className="btn btn--primary" to="/users">
            Gerenciar usuários
          </Link>
        </header>

        <TechnologyFilter value={technology} onChange={setTechnology} />
        {successMessage && <p role="status">{successMessage}</p>}
        {actionError && <p role="alert">{actionError}</p>}
        {mentorsError && <p role="alert">{mentorsError}</p>}

        <section className="card admin-mentors-panel">
          <div className="mentorship-section-header">
            <div>
              <h2>Mentores cadastrados</h2>
              <p className="page-subtitle">Dados carregados da API de mentores.</p>
            </div>
          </div>

          {mentorsLoading ? (
            <p role="status">Carregando mentores…</p>
          ) : mentors.length === 0 ? (
            <p className="modal-message">Nenhum mentor encontrado.</p>
          ) : (
            <div className="admin-mentors-head">
              <span>Mentor</span>
              <span>Disponibilidade</span>
              <span>Meio de contato</span>
              <span>Avaliação</span>
            </div>
          )}

          <div className="list-divider">
            {mentors.map((mentor) => (
              <article className="admin-mentor-row" key={mentor.id}>
                <div>
                  <div className="admin-mentor-name-row">
                    <h3 className="user-name-with-avatar">
                      <Link className="text-link user-name-with-avatar" to={`/users/${encodeURIComponent(mentor.username)}`}>
                        <Avatar user={mentor} size="sm" />
                        {mentor.name}
                      </Link>
                    </h3>
                    <span className="status-badge">Ativo</span>
                  </div>
                  <p className="mini-meta">{mentor.email}</p>
                  <div className="chip-list">
                    {mentor.tags.map((tag) => (
                      <span className="chip" key={tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <span>{mentor.availability}</span>
                <span>{mentor.contactMethod}</span>
                <span>
                  {mentor.hasRating ? `${mentor.rating.toFixed(1)} / 5.0` : "Sem avaliações"}
                  <br />
                  <span className="mini-meta">{mentor.sessions} sessões</span>
                </span>
              </article>
            ))}
          </div>
        </section>
      </Layout>
    );
  }

  if (isMentor) {
    return (
      <Layout>
        <header className="page-header">
          <h1 className="page-title">Sistema de Mentoria Alunos</h1>
          <p className="page-subtitle">Aprove, recuse e acompanhe as solicitações recebidas.</p>
        </header>

        {successMessage && <p role="status">{successMessage}</p>}
        {actionError && <p role="alert">{actionError}</p>}
        {mentorshipsError && <p role="alert">{mentorshipsError}</p>}
        <MentorshipNotifications pendingRequests={pendingRequests} unreadMessages={unreadMessages} />

        <section className="card mentorship-status-panel">
          <div className="mentorship-section-header">
            <div>
              <h2>Solicitações recebidas</h2>
              <p className="page-subtitle">Aprove ou recuse pedidos de mentoria dos alunos.</p>
            </div>
          </div>

          {mentorshipsLoading ? (
            <p role="status">Carregando solicitações…</p>
          ) : receivedMentorships.length === 0 ? (
            <p className="modal-message">Nenhuma solicitação de mentoria recebida até agora.</p>
          ) : (
            <div className="list-divider">
              {pagedReceivedMentorships.items.map((mentorship) => (
                <MentorshipRow mentorship={mentorship} perspective="mentor" key={mentorship.id}>
                  {mentorship.status === "REQUESTED" ? (
                    <div className="mentorship-actions">
                      <Button
                        className="btn--primary btn--small"
                        disabled={actionLoading}
                        onClick={() => handleConfirmedStatus(mentorship, "APPROVED")}
                      >
                        Aprovar
                      </Button>
                      <Button
                        className="btn--small btn--danger"
                        disabled={actionLoading}
                        onClick={() => handleConfirmedStatus(mentorship, "CANCELLED")}
                      >
                        Recusar
                      </Button>
                    </div>
                  ) : (
                    <div className="mentorship-actions">
                      {mentorship.status === "APPROVED" && (
                        <>
                          <Button
                            className="btn--primary btn--small"
                            onClick={() => setChatMentorship(mentorship)}
                          >
                            Combinar / reagendar
                          </Button>
                          <Button
                            className="btn--small"
                            disabled={actionLoading}
                            onClick={() => handleConfirmedStatus(mentorship, "COMPLETED")}
                          >
                            Concluir mentoria
                          </Button>
                          <Button
                            className="btn--small btn--danger"
                            disabled={actionLoading}
                            onClick={() => handleConfirmedStatus(mentorship, "CANCELLED")}
                          >
                            Cancelar
                          </Button>
                        </>
                      )}
                      {mentorship.status !== "APPROVED" && (
                        <p className="mini-meta">{mentorship.statusInfo.description}</p>
                      )}
                    </div>
                  )}
                </MentorshipRow>
              ))}
            </div>
          )}
        </section>
        {!mentorshipsLoading && receivedMentorships.length > mentorItemsPerPage && (
          <Pagination
            currentPage={pagedReceivedMentorships.currentPage}
            totalItems={receivedMentorships.length}
            itemsPerPage={mentorItemsPerPage}
            itemLabel="solicitações"
            onPageChange={setReceivedPage}
          />
        )}

        {chatMentorship && (
          <MentorshipChatModal
            mentorship={chatMentorship}
            currentUserId={user.id}
            onClose={closeChat}
          />
        )}
      </Layout>
    );
  }

  return (
    <Layout>
      <header className="page-header">
        <h1 className="page-title">Sistema de Mentoria</h1>
        <p className="page-subtitle">Conecte-se com mentores especializados na sua stack</p>
      </header>

      {successMessage && <p role="status">{successMessage}</p>}
      {actionError && <p role="alert">{actionError}</p>}
      {mentorshipsError && <p role="alert">{mentorshipsError}</p>}
      <MentorshipNotifications pendingRequests={pendingRequests} unreadMessages={unreadMessages} />

      <div className="mentorship-columns">
        <section className="mentorship-column" aria-labelledby="available-mentors-title">
          <div className="mentorship-column-heading">
            <h2 id="available-mentors-title">Mentorias disponíveis</h2>
            <p className="page-subtitle">Encontre um mentor para sua próxima sessão.</p>
          </div>
          <TechnologyFilter
            value={technology}
            onChange={(value) => {
              setTechnology(value);
              setAvailablePage(1);
            }}
            className="mentorship-technology-filter"
          />
          {mentorsError && <p role="alert">{mentorsError}</p>}
          {mentorsLoading ? (
            <p role="status">Carregando mentores…</p>
          ) : mentors.length === 0 ? (
            <section className="card mentorship-empty-state">
              <p className="modal-message">Nenhum mentor encontrado para a tecnologia selecionada.</p>
            </section>
          ) : (
            <div className="mentorship-mentor-list">
              {pagedMentors.items.map((mentor) => (
                <MentorCard key={mentor.id} mentor={mentor} onSchedule={openRequest} />
              ))}
            </div>
          )}
          {!mentorsLoading && (
            <Pagination
              currentPage={pagedMentors.currentPage}
              totalItems={mentors.length}
              itemsPerPage={itemsPerPage}
              itemLabel="mentores"
              onPageChange={setAvailablePage}
            />
          )}
        </section>

        <div className="mentorship-column">
          <div className="mentorship-column-heading">
            <h2>Solicitações e mentorias em andamento</h2>
            <p className="page-subtitle">Acompanhe seus pedidos, conversas e avaliações pendentes.</p>
          </div>
          <section className="card mentorship-status-panel mentorship-column-panel">
            {mentorshipsLoading ? (
              <p role="status">Carregando suas mentorias…</p>
            ) : otherMentorships.length === 0 ? (
              <p className="modal-message">Você não tem solicitações ou mentorias em andamento.</p>
            ) : (
              <div className="mentorship-page-list list-divider">
                {pagedOtherMentorships.items.map((mentorship) => (
                  <MentorshipRow mentorship={mentorship} key={mentorship.id}>
                    {mentorship.status === "APPROVED" && (
                      <>
                        <Button
                          className="btn--primary btn--small"
                          onClick={() => setChatMentorship(mentorship)}
                        >
                          Combinar / reagendar
                        </Button>
                        <Button
                          className="btn--small btn--danger"
                          disabled={actionLoading}
                          onClick={() => handleConfirmedStatus(mentorship, "CANCELLED")}
                        >
                          Cancelar mentoria
                        </Button>
                      </>
                    )}
                    {mentorship.status === "REQUESTED" && (
                      <Button
                        className="btn--small btn--danger"
                        disabled={actionLoading}
                        onClick={() => handleConfirmedStatus(mentorship, "CANCELLED")}
                      >
                        Cancelar
                      </Button>
                    )}
                    {mentorship.canEvaluate && (
                      <Button className="btn--primary btn--small" onClick={() => openEvaluation(mentorship)}>
                        Avaliar
                      </Button>
                    )}
                  </MentorshipRow>
                ))}
              </div>
            )}
          </section>
          {!mentorshipsLoading && otherMentorships.length > 0 && (
            <Pagination
              currentPage={pagedOtherMentorships.currentPage}
              totalItems={otherMentorships.length}
              itemsPerPage={itemsPerPage}
              itemLabel="solicitações"
              onPageChange={setOtherPage}
            />
          )}

          <div className="mentorship-column-heading">
            <h2>Mentorias avaliadas</h2>
            <p className="page-subtitle">Sessões concluídas que você já avaliou.</p>
          </div>
          <section className="card mentorship-status-panel mentorship-column-panel">
            {mentorshipsLoading ? (
              <p role="status">Carregando suas mentorias…</p>
            ) : evaluatedMentorships.length === 0 ? (
              <p className="modal-message">Você ainda não avaliou uma mentoria.</p>
            ) : (
              <div className="mentorship-page-list list-divider">
                {pagedEvaluations.items.map((mentorship) => (
                  <MentorshipRow mentorship={mentorship} key={mentorship.id} />
                ))}
              </div>
            )}
          </section>
          {!mentorshipsLoading && evaluatedMentorships.length > 0 && (
            <Pagination
              currentPage={pagedEvaluations.currentPage}
              totalItems={evaluatedMentorships.length}
              itemsPerPage={itemsPerPage}
              itemLabel="avaliações"
              onPageChange={setEvaluatedPage}
            />
          )}
        </div>
      </div>

      {selectedMentor && (
        <MentorshipRequestModal
          mentor={selectedMentor}
          onClose={() => {
            setSelectedMentor(null);
            clearMessages();
          }}
          onConfirm={handleRequestMentorship}
          error={actionError}
          loading={actionLoading}
        />
      )}

      {chatMentorship && (
        <MentorshipChatModal
          mentorship={chatMentorship}
          currentUserId={user.id}
          onClose={closeChat}
        />
      )}

      {evaluationMentorship && (
        <MentorshipEvaluationModal
          mentorship={evaluationMentorship}
          onClose={() => {
            setEvaluationMentorship(null);
            clearMessages();
          }}
          onSubmit={handleEvaluate}
          error={actionError}
          loading={actionLoading}
        />
      )}
    </Layout>
  );
}

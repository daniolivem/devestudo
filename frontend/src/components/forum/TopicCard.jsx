import Button from "../ui/Button";
import VoteButton from "./VoteButton";
import Avatar from "../ui/Avatar";
import { Link } from "react-router-dom";
import { formatLastInteraction } from "../../utils/forum";
import ReportButton from "../ui/ReportButton";

export default function TopicCard({ topic, isAdmin, isMentor, canVote = true, onOpen, onEdit, onDelete, onUpvote }) {
  const canManage = isAdmin || topic.canManage || (isMentor && topic.createdByCurrentMentor);
  const author = topic.user || topic.author;
  const authorName = topic.user?.name || topic.author?.name || topic.author || "Usuário";

  function handleKeyboardOpen(e) {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onOpen(topic);
    }
  }

  return (
    <article
      className="card topic-card topic-card--clickable"
      role="link"
      aria-label={`Abrir tópico: ${topic.title}`}
      onClick={() => onOpen(topic)}
      tabIndex="0"
      onKeyDown={handleKeyboardOpen}
    >
      <div className="topic-card-main">
        <div className="topic-card-heading">
          <h2 className="topic-title">{topic.title}</h2>
          {topic.resolved && <span className="forum-resolved-badge">Resolvido</span>}
        </div>
        <p className="topic-meta topic-card-meta">
          <span className="user-name-with-avatar">
            <Avatar user={author} size="md" className="forum-avatar" />
            {author?.username ? (
              <Link
                className="text-link"
                to={`/users/${encodeURIComponent(author.username)}`}
                onClick={(event) => event.stopPropagation()}
              >
                por {authorName}
              </Link>
            ) : (
              <span>por {authorName}</span>
            )}
          </span>
          <span>•</span>
          <span>Última interação {formatLastInteraction(topic.lastInteractionHours)}</span>
          <span>•</span>
          <span>{topic.repliesCount} respostas</span>
          {isMentor && topic.createdByCurrentMentor && (
            <>
              <span>•</span>
              <span>Criado por você</span>
            </>
          )}
        </p>
        {topic.content && <p className="topic-preview">{topic.content}</p>}
        {topic.tags.length > 0 && (
          <div className="chip-list topic-card-tags">
            {topic.tags.map((tag) => (
              <span className="chip" key={tag}>
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="topic-side">
        {canVote && (
          <VoteButton
            count={topic.votes}
            hasVoted={topic.hasVoted}
            label="Votar no tópico"
            onClick={(e) => {
              e.stopPropagation();
              onUpvote(topic.id);
            }}
          />
        )}
        {canManage ? (
          <div className="forum-admin-actions">
            <Button
              className="btn--small"
              onClick={(e) => {
                e.stopPropagation();
                onOpen(topic);
              }}
            >
              {isAdmin ? "Moderar" : "Abrir"}
            </Button>
            <Button
              className="btn--small btn--danger"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(topic);
              }}
            >
              Editar
            </Button>
            <Button
              className="btn--small"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(topic.id);
              }}
            >
              Excluir
            </Button>
          </div>
        ) : (
          <p className="topic-replies mini-meta">
            {topic.repliesCount}
            <br />
            respostas
          </p>
        )}
        {topic.userId !== topic.currentUserId && (
          <ReportButton targetType="THREAD" targetId={topic.id} />
        )}
      </div>
    </article>
  );
}

import Button from "../ui/Button";
import VoteButton from "./VoteButton";
import Avatar from "../ui/Avatar";
import { Link } from "react-router-dom";
import ForumContent from "./ForumContent";
import { formatForumDate } from "../../utils/forum";
import ReportButton from "../ui/ReportButton";

export default function ReplyCard({ reply, isAdmin, canReport = true, onDelete, onUpvote }) {
  const author = reply.user || reply.author;
  const authorName = reply.user?.name || reply.author?.name || reply.author || "Usuário";

  return (
    <article className="card reply-card">
      <div className="reply-header">
        <div>
          <span className="user-name-with-avatar">
            <Avatar user={author} size="md" className="forum-avatar" />
            {author?.username ? (
              <Link className="text-link" to={`/users/${encodeURIComponent(author.username)}`}>
                <strong>{authorName}</strong>
              </Link>
            ) : (
              <strong>{authorName}</strong>
            )}
          </span>
          <p className="mini-meta">{formatForumDate(reply.time)}</p>
        </div>
        <div className="reply-actions">
          <VoteButton
            count={reply.votes}
            hasVoted={reply.hasVoted}
            compact
            onClick={onUpvote}
            label="Votar na resposta"
          />
          {isAdmin && (
            <Button className="btn--small btn--danger" onClick={onDelete}>
              Excluir resposta
            </Button>
          )}
          {canReport && <ReportButton targetType="REPLY" targetId={reply.id} />}
        </div>
      </div>
      <ForumContent>{reply.content}</ForumContent>
    </article>
  );
}

import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import {
  getErrorMessage,
  listMentorshipMessages,
  sendMentorshipMessage,
} from "../../services/mentorshipService";

function formatTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MentorshipChatModal({ mentorship, currentUserId, onClose }) {
  const [messages, setMessages] = useState([]);
  const [meta, setMeta] = useState({
    locked: mentorship.status !== "APPROVED",
    deleted: mentorship.status === "COMPLETED",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  const isMentor = mentorship.mentorId === currentUserId;
  const counterpartName = isMentor ? mentorship.studentName : mentorship.mentorName;
  const counterpartUsername = isMentor ? mentorship.studentUsername : mentorship.mentorUsername;

  const load = useCallback(async () => {
    try {
      const data = await listMentorshipMessages(mentorship.id);
      setMessages(data.messages);
      setMeta({
        locked: Boolean(data.locked),
        deleted: Boolean(data.deleted),
      });
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [mentorship.id]);

  useEffect(() => {
    const initial = window.setTimeout(load, 0);
    const interval = window.setInterval(load, 10000);

    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [load]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  async function handleSend(event) {
    event.preventDefault();
    const text = content.trim();

    if (!text || sending) return;

    setSending(true);
    setError("");

    try {
      await sendMentorshipMessage(mentorship.id, text);
      setContent("");
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section
        className="card modal-card modal-card--chat"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mentorship-chat-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header chat-header">
          <div>
            <h2 id="mentorship-chat-title">Mensagens da mentoria</h2>
            <p className="page-subtitle">
              Conversa com{" "}
              <Link className="text-link user-name-with-avatar" to={`/users/${encodeURIComponent(counterpartUsername)}`}>
                <Avatar
                  name={counterpartName}
                  photo={isMentor ? mentorship.studentPhoto : mentorship.mentorPhoto}
                  size="sm"
                />
                {counterpartName}
              </Link>
            </p>
          </div>
          <Button className="btn--small" onClick={onClose}>
            Fechar
          </Button>
        </div>

        <div className="chat-messages" aria-live="polite">
          {loading && messages.length === 0 && (
            <p role="status" className="sr-only">
              Carregando mensagens…
            </p>
          )}

          {!loading && meta.deleted && (
            <p className="chat-notice">
              As mensagens desta mentoria foram apagadas após a conclusão.
            </p>
          )}

          {!loading && !meta.deleted && messages.length === 0 && (
            <p className="chat-notice">Nenhuma mensagem ainda. Combine os detalhes da mentoria por aqui.</p>
          )}

          {messages.map((message) => {
            const own = message.senderId === currentUserId || message.sender?.id === currentUserId;
            const senderName = message.sender?.name || "Participante";

            return (
              <article className={own ? "chat-message chat-message--own" : "chat-message"} key={message.id}>
                <div className="chat-bubble">
                  <div className="chat-bubble-head">
                    <span className="chat-sender">
                      <Avatar user={message.sender} size="sm" />
                      {message.sender?.username ? (
                        <Link className="text-link" to={`/users/${encodeURIComponent(message.sender.username)}`}>
                          <strong>{senderName}</strong>
                        </Link>
                      ) : (
                        <strong>{senderName}</strong>
                      )}
                    </span>
                    <span className="mini-meta">{formatTime(message.createdAt)}</span>
                  </div>
                  <p>{message.content}</p>
                </div>
              </article>
            );
          })}

          <div ref={endRef} />
        </div>

        {error && <p role="alert">{error}</p>}

        {meta.locked && !meta.deleted && (
          <p className="chat-notice">
            As mensagens ficam bloqueadas enquanto a mentoria não estiver aprovada ou após a conclusão.
          </p>
        )}

        {!meta.locked && (
          <>
            <p className="mini-meta">Use esta conversa para combinar ou reagendar a sessão.</p>
            <form className="chat-form" onSubmit={handleSend}>
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Escreva uma mensagem..."
                rows="2"
                maxLength={1000}
                disabled={sending}
              />
              <div className="chat-form-actions">
                <span className="mini-meta">{content.length}/1000</span>
                <Button className="btn--primary" type="submit" disabled={sending || !content.trim()}>
                  {sending ? "Enviando..." : "Enviar"}
                </Button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

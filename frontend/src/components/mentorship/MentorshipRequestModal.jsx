import { useState } from "react";
import { Link } from "react-router-dom";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";

export default function MentorshipRequestModal({ mentor, onClose, onConfirm, error = "", loading = false }) {
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [localError, setLocalError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLocalError("");

    if (!message.trim()) {
      setLocalError("Informe uma mensagem para o mentor.");
      return;
    }

    if (message.length > 500) {
      setLocalError("A mensagem deve ter no máximo 500 caracteres.");
      return;
    }

    if (!email || !email.includes("@")) {
      setLocalError("Informe um e-mail válido para contato.");
      return;
    }

    setSubmitting(true);

    try {
      await onConfirm(message.trim(), email);
    } catch {
      // A mensagem de erro da API é recebida pela prop error.
    } finally {
      setSubmitting(false);
    }
  }

  const isBusy = loading || submitting;

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section
        className="card modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mentorship-request-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="mentorship-request-title" className="user-name-with-avatar">
              Solicitar mentoria com{" "}
              <Link className="text-link user-name-with-avatar" to={`/users/${encodeURIComponent(mentor.username)}`}>
                <Avatar user={mentor} size="sm" /> {mentor.name}
              </Link>
            </h2>
            <p className="page-subtitle">As sessões acontecem fora da plataforma</p>
          </div>
        </div>

        <div className="mentor-session-summary">
          <p>
            Após sua solicitação, o mentor poderá aprovar o pedido e combinar canal, horário e formato da conversa
            conforme as preferências abaixo. Use o chat da mentoria para combinar ou reagendar a sessão.
          </p>

          <div className="mentor-session-details">
            <div>
              <strong>Disponibilidade</strong>
              <span>{mentor.availability}</span>
            </div>
            <div>
              <strong>Meio de contato</strong>
              <span>{mentor.contactMethod}</span>
            </div>
            <div>
              <strong>Formato</strong>
              <span>{mentor.format}</span>
            </div>
            <div>
              <strong>Orientações</strong>
              <span>{mentor.instructions}</span>
            </div>
          </div>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="input-group">
            <label>E-mail para contato</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="exemplo@email.com"
              required
            />
            <span className="mini-meta">{email.length}</span>
          </div>

          <div className="input-group">
            <label>Mensagem para o mentor</label>
            <textarea
              name="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Conte brevemente o que você quer estudar ou resolver..."
              rows="5"
              maxLength={500}
            required
            />
            <span className="mini-meta">{message.length}/500</span>
          </div>

          {(localError || error) && <p role="alert">{localError || error}</p>}

          <div className="modal-actions">
            <Button onClick={onClose} disabled={isBusy}>
              Cancelar
            </Button>
            <Button className="btn--primary" type="submit" disabled={isBusy}>
              {isBusy ? "Enviando..." : "Solicitar mentoria"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

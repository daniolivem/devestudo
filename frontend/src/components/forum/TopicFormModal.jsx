import { useState } from "react";
import Button from "../ui/Button";
import { forumTags } from "../../services/forumService";

export default function TopicFormModal({
  title,
  subtitle,
  submitLabel,
  initialTopic = {},
  tags = forumTags,
  error = "",
  onClose,
  onSubmit,
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(e.currentTarget);
    const payload = {
      originalTitle: String(formData.get("originalTitle") || ""),
      title: String(formData.get("title") || "").trim(),
      content: String(formData.get("content") || "").trim(),
      tags: formData.getAll("tags").map((tag) => String(tag)),
    };

    if (!payload.title || !payload.content) {
      setLocalError("Preencha título e conteúdo para publicar.");
      return;
    }

    setLocalError("");
    setIsSubmitting(true);

    try {
      await onSubmit(payload);
    } catch {
      // A mensagem é exibida pelo componente pai através da prop `error`.
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleClose() {
    if (!isSubmitting) onClose();
  }

  const feedback = error || localError;

  return (
    <div className="modal-backdrop" role="presentation" onClick={handleClose}>
      <section
        className="card modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="thread-form-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="thread-form-title">{title}</h2>
            <p className="page-subtitle">{subtitle}</p>
          </div>
        </div>

        <form className="modal-form" onSubmit={handleSubmit} aria-busy={isSubmitting}>
          <input type="hidden" name="originalTitle" value={initialTopic.title || ""} />

          <div className="input-group">
            <label>Título</label>
            <input
              name="title"
              defaultValue={initialTopic.title || ""}
              placeholder="Ex: Como estudar React Hooks?"
              maxLength={100}
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="input-group">
            <label>Conteúdo</label>
            <textarea
              name="content"
              defaultValue={initialTopic.content || ""}
              placeholder="Descreva sua dúvida ou discussão..."
              rows="6"
              maxLength={2000}
              required
              disabled={isSubmitting}
            />
            <span className="mini-meta">Para inserir código, envolva-o entre três crases (```).</span>
          </div>

          <fieldset className="tag-fieldset" disabled={isSubmitting}>
            <legend>Tecnologias</legend>
            <div className="tag-options">
              {tags.map((tag) => (
                <label className="tag-option" key={tag}>
                  <input type="checkbox" name="tags" value={tag} defaultChecked={initialTopic.tags?.includes(tag)} />
                  <span>{tag}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {feedback && <p role="alert">{feedback}</p>}

          <div className="modal-actions">
            <Button onClick={handleClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button className="btn--primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Enviando..." : submitLabel}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

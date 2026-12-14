import Button from "./Button";

export default function ConfirmModal({
  title,
  message,
  confirmLabel = "Excluir",
  cancelLabel = "Cancelar",
  danger = true,
  onConfirm,
  onCancel,
}) {
  return (
    <div className="modal-backdrop" role="presentation" onClick={onCancel}>
      <section
        className="card modal-card modal-card--small"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="confirm-title">{title}</h2>
          </div>
        </div>

        <p className="modal-message" id="confirm-message">
          {message}
        </p>

        <div className="modal-actions">
          <Button onClick={onCancel}>{cancelLabel}</Button>
          <Button className={danger ? "btn--danger" : "btn--primary"} onClick={onConfirm} autoFocus>
            {confirmLabel}
          </Button>
        </div>
      </section>
    </div>
  );
}

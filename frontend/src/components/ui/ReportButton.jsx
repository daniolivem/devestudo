import { useId, useState } from 'react';
import Button from './Button';
import { createReport } from '../../services/adminService';
import { getErrorMessage } from '../../services/errors';

export default function ReportButton({ targetType, targetId, className = '' }) {
  const reasonId = useId();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function close() {
    if (busy) return;
    setOpen(false);
    setError('');
  }

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const reason = String(new FormData(form).get('reason') || '').trim();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await createReport({ targetType, targetId, reason });
      form.reset();
      setOpen(false);
      setMessage('Denúncia enviada para análise.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`report-control ${className}`} onClick={(event) => event.stopPropagation()}>
      {!open ? (
        <Button className="btn--small" onClick={() => { setOpen(true); setMessage(''); setError(''); }}>
          Denunciar
        </Button>
      ) : (
        <div className="modal-backdrop" role="presentation" onClick={close}>
          <section
            className="card modal-card modal-card--small"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${reasonId}-title`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2 id={`${reasonId}-title`}>Denunciar conteúdo</h2>
                <p className="page-subtitle">Explique o motivo para a equipe analisar.</p>
              </div>
            </div>
            <form className="modal-form report-form" onSubmit={submit} aria-busy={busy}>
              <div className="input-group">
                <label htmlFor={reasonId}>Motivo da denúncia</label>
                <textarea
                  id={reasonId}
                  name="reason"
                  minLength={10}
                  maxLength={1000}
                  rows="4"
                  required
                  disabled={busy}
                  autoFocus
                />
              </div>
              {error && <p role="alert">{error}</p>}
              <div className="modal-actions">
                <Button type="button" className="btn--small" onClick={close} disabled={busy}>Cancelar</Button>
                <Button type="submit" className="btn--small btn--danger" disabled={busy}>
                  {busy ? 'Enviando…' : 'Enviar denúncia'}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
      {message && <span role="status">{message}</span>}
    </div>
  );
}

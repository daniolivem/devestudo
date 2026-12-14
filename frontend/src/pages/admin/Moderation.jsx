import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import Button from '../../components/ui/Button';
import Pagination from '../../components/ui/Pagination';
import { useAuthSession } from '../../hooks/useAuthSession';
import { getErrorMessage } from '../../services/errors';
import { listAuditLogs, listReports, reviewReport } from '../../services/adminService';

const targetLabel = { THREAD: 'Tópico', REPLY: 'Resposta', GROUP: 'Grupo', PROFILE: 'Perfil' };
const statusLabel = { OPEN: 'Pendente', RESOLVED: 'Resolvida', DISMISSED: 'Arquivada' };
const pageSize = 20;

function reportTargetLink(report) {
  if (report.targetType === 'THREAD') return `/forum/${report.targetId}`;
  if (report.targetType === 'PROFILE') return `/users/${encodeURIComponent(report.target?.username || report.targetId)}`;
  if (report.targetType === 'GROUP') return `/groups?status=ALL`;
  if (report.targetType === 'REPLY' && report.target?.thread?.id) return `/forum/${report.target.thread.id}`;
  return null;
}

export default function Moderation() {
  const { user, loading: sessionLoading } = useAuthSession();
  const [tab, setTab] = useState('reports');
  const [status, setStatus] = useState('OPEN');
  const [page, setPage] = useState(1);
  const [reports, setReports] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [reportTotal, setReportTotal] = useState(0);
  const [auditTotal, setAuditTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (tab === 'reports') {
        const result = await listReports({ page, limit: pageSize, status });
        setReports(result.items || []);
        setReportTotal(result.total || 0);
      } else {
        const result = await listAuditLogs({ page, limit: pageSize });
        setAuditLogs(result.items || []);
        setAuditTotal(result.total || 0);
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [page, status, tab]);

  useEffect(() => {
    if (user?.role !== 'ADMIN') return undefined;
    const timer = window.setTimeout(() => load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, user]);

  async function handleReview(reportId, decision, event) {
    const resolution = String(new FormData(event.currentTarget).get('resolution') || '').trim();
    setBusyId(reportId);
    setError('');
    try {
      await reviewReport(reportId, { status: decision, resolution });
      if (status === 'OPEN' && reports.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      } else {
        await load();
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyId('');
    }
  }

  if (sessionLoading) return <Layout><p role="status">Validando sessão…</p></Layout>;
  if (!user) return <Navigate to="/" replace />;
  if (user.role !== 'ADMIN') return <Navigate to="/dashboard" replace />;

  return (
    <Layout>
      <header className="page-header">
        <div>
          <h1 className="page-title">Moderação e auditoria</h1>
          <p className="page-subtitle">Revise denúncias e consulte ações administrativas.</p>
        </div>
      </header>
      <div className="moderation-tabs" role="tablist" aria-label="Moderação administrativa">
        <Button role="tab" aria-selected={tab === 'reports'} onClick={() => { setTab('reports'); setPage(1); }}>Denúncias</Button>
        <Button role="tab" aria-selected={tab === 'audit'} onClick={() => { setTab('audit'); setPage(1); }}>Trilha de auditoria</Button>
      </div>

      {tab === 'reports' && (
        <div className="input-group moderation-status-filter">
          <label htmlFor="report-status">Status das denúncias</label>
          <select id="report-status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="OPEN">Pendentes</option>
            <option value="RESOLVED">Resolvidas</option>
            <option value="DISMISSED">Arquivadas</option>
          </select>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {loading ? <p role="status">Carregando…</p> : tab === 'reports' ? (
        reports.length ? (
          <div className="stack">
            {reports.map((report) => {
              const targetLink = reportTargetLink(report);
              const targetTitle = report.target?.title || report.target?.name || report.target?.content || report.target?.username || 'Conteúdo indisponível';
              return (
                <article className="card moderation-report" key={report.id}>
                  <div className="admin-panel-title">
                    <h2>{targetLabel[report.targetType]} denunciado</h2>
                    <span className="status-badge">{statusLabel[report.status]}</span>
                  </div>
                  <p><strong>Conteúdo: </strong>{targetLink ? <Link className="text-link" to={targetLink}>{targetTitle}</Link> : targetTitle}</p>
                  <p><strong>Denunciante: </strong>{report.reporter?.name || 'Conta removida'}</p>
                  <p><strong>Motivo: </strong>{report.reason}</p>
                  <p className="mini-meta">{new Date(report.createdAt).toLocaleString('pt-BR')}</p>
                  {report.status === 'OPEN' ? (
                    <form className="moderation-review-form" onSubmit={(event) => {
                      event.preventDefault();
                      handleReview(report.id, 'RESOLVED', event);
                    }}>
                      <label>
                        Nota de análise (opcional)
                        <textarea name="resolution" maxLength={1000} rows="2" />
                      </label>
                      <div className="modal-actions">
                        <Button type="submit" className="btn--primary" disabled={busyId === report.id}>
                          {busyId === report.id ? 'Salvando…' : 'Resolver'}
                        </Button>
                        <Button
                          type="button"
                          className="btn--danger"
                          disabled={busyId === report.id}
                          onClick={(event) => {
                            const form = event.currentTarget.closest('form');
                            handleReview(report.id, 'DISMISSED', { currentTarget: form });
                          }}
                        >
                          Arquivar
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <p><strong>Análise: </strong>{report.resolution || statusLabel[report.status]}</p>
                  )}
                </article>
              );
            })}
          </div>
        ) : <p className="card modal-message">Nenhuma denúncia neste status.</p>
      ) : (
        auditLogs.length ? (
          <div className="stack">
            {auditLogs.map((entry) => (
              <article className="card audit-log-row" key={entry.id}>
                <div className="admin-panel-title">
                  <strong>{entry.action}</strong>
                  <span className="mini-meta">{new Date(entry.createdAt).toLocaleString('pt-BR')}</span>
                </div>
                <p>{entry.targetType} · {entry.targetId}</p>
                <p className="mini-meta">Responsável: {entry.actor?.name || 'Conta removida'}</p>
                {entry.details && <pre className="audit-details">{JSON.stringify(entry.details, null, 2)}</pre>}
              </article>
            ))}
          </div>
        ) : <p className="card modal-message">Nenhuma ação administrativa registrada.</p>
      )}
      {!loading && (
        <Pagination
          currentPage={page}
          totalItems={tab === 'reports' ? reportTotal : auditTotal}
          itemsPerPage={pageSize}
          itemLabel={tab === 'reports' ? 'denúncias' : 'ações'}
          onPageChange={setPage}
        />
      )}
    </Layout>
  );
}

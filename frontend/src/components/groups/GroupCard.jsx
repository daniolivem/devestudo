import Button from "../ui/Button";
import ReportButton from "../ui/ReportButton";

export default function GroupCard({ group, isMentor, isAdmin = false, currentUserId, onOpen, onEdit, onDelete, onRequest, onLeave, busy = false }) {
  const isOwner = group.creatorId === currentUserId;
  const canManage = isAdmin || (isMentor && isOwner);
  const isMember = group.members.some(
    (member) => member.userId === currentUserId || member.user?.id === currentUserId,
  );

  return (
    <article className="card group-card" aria-busy={busy}>
      <div className="group-card-title-row">
        <h2>{group.title}</h2>
        {isOwner && <span className="status-badge">Criado por você</span>}
        {group.status === "CLOSED" && <span className="status-badge status-badge--blocked">Encerrado</span>}
      </div>
      <p className="group-meta">
        {group.membersCount} {group.membersCount === 1 ? "membro" : "membros"}
        <span style={{ margin: "0 12px" }}>•</span>
        {group.time}
      </p>
      {group.description && <p className="group-description">{group.description}</p>}
      <div className="group-card-footer">
        <div className="group-card-resources">
          {group.tags.length > 0 && (
            <div className="chip-list">
              {group.tags.map((tag) => (
                <span className="chip" key={tag}>
                  {tag}
                </span>
              ))}
            </div>
          )}
          {group.materialsUrl && (
            <a className="text-link group-materials-link" href={group.materialsUrl} target="_blank" rel="noreferrer">
              Materiais do grupo
            </a>
          )}
        </div>
        <div className="group-actions">
          {!isOwner && <ReportButton targetType="GROUP" targetId={group.id} />}
          <Button className="btn--small" onClick={() => onOpen(group)} disabled={busy}>
            {canManage ? "Gerenciar" : "Abrir grupo"}
          </Button>
          {canManage ? (
            <>
              <Button className="btn--small" onClick={() => onEdit(group)} disabled={busy}>
                Editar
              </Button>
              <Button className="btn--small btn--danger" onClick={() => onDelete(group)} disabled={busy}>
                Excluir
              </Button>
            </>
          ) : isMember ? (
            <Button className="btn--small btn--danger" onClick={() => onLeave(group)} disabled={busy}>
              {busy ? "Processando..." : "Sair do grupo"}
            </Button>
          ) : (
            <Button
              className="btn--small"
              onClick={() => onRequest(group)}
              disabled={busy || group.status === "CLOSED"}
            >
              {busy ? "Processando..." : "Solicitar entrada"}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

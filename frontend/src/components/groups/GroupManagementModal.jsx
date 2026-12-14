import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import * as groupService from "../../services/groupService";

export default function GroupManagementModal({
  group: initialGroup,
  currentUserId,
  isAdmin = false,
  isMentor = false,
  onClose,
  onEdit,
}) {
  const [group, setGroup] = useState(initialGroup);
  const [loading, setLoading] = useState(true);
  const [busyMemberId, setBusyMemberId] = useState("");
  const [error, setError] = useState("");

  const loadGroup = useCallback(async () => {
    setError("");

    try {
      const { group: details } = await groupService.getGroupDetails(initialGroup.id);
      setGroup(groupService.normalizeGroup(details));
    } catch (requestError) {
      setError(groupService.getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [initialGroup.id]);

  useEffect(() => {
    const request = window.setTimeout(() => {
      loadGroup();
    }, 0);

    return () => window.clearTimeout(request);
  }, [loadGroup]);

  const canManage = isAdmin || (isMentor && group.creatorId === currentUserId);
  const isApprovedMember = group.members?.some((member) => member.userId === currentUserId);
  const isPendingMember = group.pendingRequests?.some((member) => member.userId === currentUserId);
  const canAccessStudyRoom = canManage || isApprovedMember;

  async function handleMembershipChange(member, status) {
    setBusyMemberId(member.id);
    setError("");

    try {
      await groupService.approveGroupMember({
        groupId: group.id,
        memberId: member.id,
        status,
      });
      await loadGroup();
    } catch (requestError) {
      setError(groupService.getErrorMessage(requestError));
    } finally {
      setBusyMemberId("");
    }
  }

  async function handleRemoveMember(member) {
    if (!window.confirm(`Remover ${member.user?.name || "este membro"} do grupo?`)) return;

    setBusyMemberId(member.id);
    setError("");

    try {
      await groupService.removeGroupMember({ groupId: group.id, memberId: member.id });
      await loadGroup();
    } catch (requestError) {
      setError(groupService.getErrorMessage(requestError));
    } finally {
      setBusyMemberId("");
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section
        className="card modal-card modal-card--group-details"
        role="dialog"
        aria-modal="true"
        aria-labelledby="group-details-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="group-details-title">{group.title}</h2>
            <p className="page-subtitle">Grupo de estudo</p>
          </div>
          <Button className="btn--small" onClick={onClose}>Fechar</Button>
        </div>

        {error && <p role="alert">{error}</p>}
        {loading ? (
          <p role="status">Carregando grupo…</p>
        ) : (
          <>
            <div className="group-detail-overview">
              <p>{group.description || "Este grupo ainda não tem uma descrição."}</p>
              <div className="group-detail-facts">
                {group.technology && <span><strong>Tecnologia:</strong> {group.technology}</span>}
                {group.level && <span><strong>Nível:</strong> {group.level}</span>}
                {group.availability && <span><strong>Disponibilidade:</strong> {group.availability}</span>}
                {group.materialsUrl && (
                  <a className="text-link" href={group.materialsUrl} target="_blank" rel="noreferrer">
                    Abrir materiais de estudo
                  </a>
                )}
              </div>
            </div>

            <div className="group-room-actions">
              {canAccessStudyRoom ? (
                <Link className="btn btn--primary" to={`/groups/${group.id}/study`}>
                  Abrir sala de estudo
                </Link>
              ) : (
                <p className="mini-meta">
                  {isPendingMember
                    ? "Sua solicitação está aguardando aprovação do mentor."
                    : "Solicite entrada no grupo para acessar a sala de estudo."}
                </p>
              )}
            </div>

            {canManage && (
              <section className="group-detail-section">
                <div className="group-detail-section-heading">
                  <h3>Solicitações de entrada</h3>
                  <span className="status-badge">{group.pendingRequests?.length || 0}</span>
                </div>
                {!group.pendingRequests?.length ? (
                  <p className="mini-meta">Não há solicitações pendentes.</p>
                ) : (
                  <div className="group-member-list">
                    {group.pendingRequests.map((member) => (
                      <div className="group-member-row" key={member.id}>
                        <div className="user-name-with-avatar">
                          <Avatar user={member.user} size="sm" />
                          {member.user?.username ? (
                            <Link className="text-link" to={`/users/${encodeURIComponent(member.user.username)}`}>
                              {member.user.name}
                            </Link>
                          ) : (
                            <span>{member.user?.name || "Usuário"}</span>
                          )}
                        </div>
                        <div className="group-member-actions">
                          <Button
                            className="btn--small btn--primary"
                            onClick={() => handleMembershipChange(member, "APPROVED")}
                            disabled={busyMemberId === member.id}
                          >
                            Aprovar
                          </Button>
                          <Button
                            className="btn--small btn--danger"
                            onClick={() => handleMembershipChange(member, "REJECTED")}
                            disabled={busyMemberId === member.id}
                          >
                            Recusar
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            <section className="group-detail-section">
              <div className="group-detail-section-heading">
                <h3>Membros</h3>
                <span className="mini-meta">{group.membersCount}</span>
              </div>
              {!group.members.length ? (
                <p className="mini-meta">Este grupo ainda não tem membros aprovados.</p>
              ) : (
                <div className="group-member-list">
                  {group.members.map((member) => (
                    <div className="group-member-row" key={member.id}>
                      <div className="user-name-with-avatar">
                        <Avatar user={member.user} size="sm" />
                        {member.user?.username ? (
                          <Link className="text-link" to={`/users/${encodeURIComponent(member.user.username)}`}>
                            {member.user.name}
                          </Link>
                        ) : (
                          <span>{member.user?.name || "Usuário"}</span>
                        )}
                      </div>
                      {canManage && (
                        <Button
                          className="btn--danger group-member-remove-icon"
                          aria-label={`Remover ${member.user?.name || "membro"} do grupo`}
                          title={`Remover ${member.user?.name || "membro"} do grupo`}
                          onClick={() => handleRemoveMember(member)}
                          disabled={busyMemberId === member.id}
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            width="18"
                            height="18"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M3 6h18" />
                            <path d="M8 6V4h8v2" />
                            <path d="m19 6-1 14H6L5 6" />
                            <path d="M10 11v5M14 11v5" />
                          </svg>
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {canManage && (
              <div className="modal-actions">
                <Button className="btn--primary" onClick={() => onEdit(group)}>
                  Editar informações do grupo
                </Button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

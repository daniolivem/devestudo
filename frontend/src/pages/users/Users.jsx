import { useCallback, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import Layout from "../../components/layout/Layout";
import Button from "../../components/ui/Button";
import Avatar from "../../components/ui/Avatar";
import Pagination from "../../components/ui/Pagination";
import { useAuthSession } from "../../hooks/useAuthSession";
import * as userService from "../../services/userService";

const usersPerPage = 10;

function UserFormModal({ user = {}, currentUserId, onClose, onSubmit, error = "", loading = false }) {
  const [localError, setLocalError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const isEditing = Boolean(user.id);

  async function handleSubmit(e) {
    e.preventDefault();
    setLocalError("");

    const formData = new FormData(e.currentTarget);
    const payload = {
      name: String(formData.get("name") || "").trim(),
      username: String(formData.get("username") || "").trim().toLowerCase(),
      email: String(formData.get("email") || "").trim(),
      role: String(formData.get("role") || "STUDENT"),
      isBlocked: String(formData.get("status") || "Ativo") === "Bloqueado",
    };
    const password = String(formData.get("password") || "");

    if (!payload.name) {
      setLocalError("Informe o nome do usuário.");
      return;
    }

    if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(payload.username)) {
      setLocalError("Informe um nome de usuário válido (3 a 30 caracteres).");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      setLocalError("Informe um e-mail válido.");
      return;
    }

    if (!isEditing) {
      if (password.length < 8) {
        setLocalError("A senha deve ter no mínimo 8 caracteres.");
        return;
      }

      if (!/\d/.test(password)) {
        setLocalError("A senha deve conter pelo menos um número.");
        return;
      }

      if (/\s/.test(password)) {
        setLocalError("A senha não deve conter espaços.");
        return;
      }

      payload.password = password;
    }

    if (user.id === currentUserId && (payload.role !== "ADMIN" || payload.isBlocked)) {
      setLocalError("Você não pode remover seu próprio acesso de administrador nem bloquear a própria conta.");
      return;
    }

    setSubmitting(true);

    try {
      await onSubmit(payload);
    } catch {
      // O erro da API é exibido pela página.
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
        aria-labelledby="user-form-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="user-form-title">{isEditing ? "Editar usuário" : "Adicionar usuário"}</h2>
            <p className="page-subtitle">Defina dados básicos, papel e status de acesso.</p>
          </div>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="grid-2">
            <div className="input-group">
              <label>Nome *</label>
              <input name="name" defaultValue={user.name || ""} placeholder="Nome completo" maxLength={120} required />
            </div>
            <div className="input-group">
              <label>Nome de usuário *</label>
              <input
                name="username"
                defaultValue={user.username || ""}
                placeholder="ex.: dani.dev"
                minLength={3}
                maxLength={30}
                pattern="[a-zA-Z0-9][a-zA-Z0-9._-]{2,29}"
                autoCapitalize="none"
                required
              />
            </div>
          </div>
          <div className="grid-2">
            <div className="input-group">
              <label>E-mail *</label>
              <input
                name="email"
                type="email"
                defaultValue={user.email || ""}
                placeholder="email@exemplo.com"
                maxLength={160}
                required
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="input-group">
              <label>Role</label>
              <select name="role" defaultValue={user.role || "STUDENT"}>
                {userService.userRoles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label>Status</label>
              <select name="status" defaultValue={user.isBlocked ? "Bloqueado" : "Ativo"}>
                <option>Ativo</option>
                <option>Bloqueado</option>
              </select>
            </div>
          </div>

          {!isEditing && (
            <div className="input-group">
              <label>Senha inicial *</label>
              <input name="password" type="password" placeholder="Mínimo 8 caracteres, com número" required />
            </div>
          )}

          {(localError || error) && <p role="alert">{localError || error}</p>}

          <div className="modal-actions">
            <Button onClick={onClose} disabled={isBusy}>
              Cancelar
            </Button>
            <Button className="btn--primary" type="submit" disabled={isBusy}>
              {isBusy ? "Salvando..." : "Salvar usuário"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function Users() {
  const { user: sessionUser, loading: sessionLoading } = useAuthSession();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [filters, setFilters] = useState({ search: "", role: "", status: "", sort: "createdAt", order: "desc" });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await userService.listUsers({ ...filters, page: currentPage, limit: usersPerPage });
      setUsers(result.items);
      setTotalUsers(result.total);
    } catch (err) {
      setError(userService.getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [currentPage, filters]);

  useEffect(() => {
    if (sessionUser?.role !== "ADMIN") return;

    const request = window.setTimeout(() => {
      load();
    }, 0);

    return () => window.clearTimeout(request);
  }, [load, sessionUser?.role]);

  async function runAction(action, successText) {
    setActionLoading(true);
    setActionError("");
    setSuccessMessage("");

    try {
      await action();
      await load();
      setSuccessMessage(successText);
      return true;
    } catch (err) {
      setActionError(userService.getErrorMessage(err));
      return false;
    } finally {
      setActionLoading(false);
    }
  }

  async function handleSave(payload) {
    const success = await runAction(
      () =>
        editingUser?.id
            ? userService.updateUser(editingUser.id, {
              name: payload.name,
          username: payload.username,
              email: payload.email,
              role: payload.role,
              isBlocked: payload.isBlocked,
            })
          : userService.createUser(payload),
      editingUser?.id ? "Usuário atualizado com sucesso." : "Usuário criado com sucesso.",
    );

    if (success) {
      setEditingUser(null);
      setCurrentPage(1);
    }
  }

  async function handleRoleChange(user, role) {
    await runAction(
      () => userService.updateUser(user.id, { role }),
      "Role atualizada com sucesso.",
    );
  }

  async function handleDelete(user) {
    if (!window.confirm(`Excluir o usuário "${user.name}"?`)) return;

    await runAction(
      () => userService.deleteUser(user.id),
      "Usuário removido com sucesso.",
    );

    setCurrentPage((page) => Math.min(page, Math.max(1, Math.ceil((totalUsers - 1) / usersPerPage))));
  }

  if (sessionLoading) return <Layout><p role="status" className="sr-only">Validando sessão…</p></Layout>;
  if (!sessionUser) return <Navigate to="/" replace />;
  if (sessionUser.role !== "ADMIN") return <Navigate to="/dashboard" replace />;

  return (
    <Layout>
      <header className="page-header users-header">
        <div>
          <h1 className="page-title">Usuários</h1>
          <p className="page-subtitle">Gerencie contas, roles e status dos usuários da comunidade.</p>
        </div>
        <Button className="btn--primary" onClick={() => setEditingUser({})}>
          Adicionar usuário
        </Button>
      </header>

      {successMessage && <p role="status">{successMessage}</p>}
      {actionError && <p role="alert">{actionError}</p>}
      {error && <p role="alert">{error}</p>}

      <section className="card users-panel">
        <div className="users-filters">
          <div className="input-group">
            <label htmlFor="users-search">Buscar usuário</label>
            <input
              id="users-search"
              type="search"
              value={filters.search}
              placeholder="Nome, @usuário ou e-mail"
              onChange={(event) => {
                setFilters((current) => ({ ...current, search: event.target.value }));
                setCurrentPage(1);
              }}
            />
          </div>
          <div className="input-group">
            <label htmlFor="users-role">Role</label>
            <select id="users-role" value={filters.role} onChange={(event) => {
              setFilters((current) => ({ ...current, role: event.target.value }));
              setCurrentPage(1);
            }}>
              <option value="">Todas</option>
              {userService.userRoles.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
            </select>
          </div>
          <div className="input-group">
            <label htmlFor="users-status">Status</label>
            <select id="users-status" value={filters.status} onChange={(event) => {
              setFilters((current) => ({ ...current, status: event.target.value }));
              setCurrentPage(1);
            }}>
              <option value="">Todos</option>
              <option value="active">Ativo</option>
              <option value="blocked">Bloqueado</option>
            </select>
          </div>
          <div className="input-group">
            <label htmlFor="users-sort">Ordenar por</label>
            <select id="users-sort" value={`${filters.sort}:${filters.order}`} onChange={(event) => {
              const [sort, order] = event.target.value.split(":");
              setFilters((current) => ({ ...current, sort, order }));
              setCurrentPage(1);
            }}>
              <option value="createdAt:desc">Mais recentes</option>
              <option value="createdAt:asc">Mais antigos</option>
              <option value="name:asc">Nome A–Z</option>
              <option value="name:desc">Nome Z–A</option>
              <option value="email:asc">E-mail A–Z</option>
            </select>
          </div>
        </div>
        <div className="users-table-head">
          <span>Usuário</span>
          <span>Role</span>
          <span>Status</span>
          <span>Ações</span>
        </div>

        {loading ? (
          <p role="status">Carregando usuários…</p>
        ) : users.length === 0 ? (
          <p className="modal-message">Nenhum usuário cadastrado.</p>
        ) : (
          <div className="list-divider">
            {users.map((user) => (
              <article className="users-table-row" key={user.id}>
                <div className="user-identity">
                  <Avatar user={user} size="sm" />
                  <div>
                    <h2>
                      <Link className="text-link" to={`/users/${encodeURIComponent(user.username)}`}>
                        {user.name}
                      </Link>
                    </h2>
                    <p className="mini-meta">@{user.username}</p>
                    <p className="mini-meta">{user.email}</p>
                  </div>
                </div>

                <div className="input-group user-role-select">
                  <label className="sr-only">Role de {user.name}</label>
                  <select
                    value={user.role}
                    disabled={actionLoading}
                    onChange={(e) => handleRoleChange(user, e.target.value)}
                  >
                    {userService.userRoles.map((role) => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </div>

                <span className={user.isBlocked ? "status-badge status-badge--blocked" : "status-badge"}>
                  {user.isBlocked ? "Bloqueado" : "Ativo"}
                </span>

                <div className="users-actions">
                  <Button className="btn--small" onClick={() => setEditingUser(user)} disabled={actionLoading}>
                    Editar
                  </Button>
                  <Button
                    className="btn--small btn--danger"
                    onClick={() => handleDelete(user)}
                    disabled={actionLoading || user.id === sessionUser.id}
                  >
                    Deletar
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}

        <Pagination
          currentPage={currentPage}
          totalItems={totalUsers}
          itemsPerPage={usersPerPage}
          itemLabel="usuários"
          onPageChange={setCurrentPage}
        />
      </section>

      {editingUser && (
        <UserFormModal
          user={editingUser}
          currentUserId={sessionUser.id}
          onClose={() => {
            setEditingUser(null);
            setActionError("");
          }}
          onSubmit={handleSave}
          error={actionError}
          loading={actionLoading}
        />
      )}
    </Layout>
  );
}

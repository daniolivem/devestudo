import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import Layout from "../../components/layout/Layout";
import Avatar from "../../components/ui/Avatar";
import BackButton from "../../components/ui/BackButton";
import StarRating from "../../components/mentorship/StarRating";
import { useAuthSession } from "../../hooks/useAuthSession";
import { getErrorMessage } from "../../services/errors";
import { getRoleLabel } from "../../services/userService";
import api from "../../services/api";
import ReportButton from "../../components/ui/ReportButton";

export default function PublicProfile() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user: sessionUser, loading: sessionLoading } = useAuthSession();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sessionUser) return;

    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const { data } = await api.get(`/profile/public/${encodeURIComponent(username)}`);
        if (active) setProfile(data.user);
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [sessionUser, username]);

  if (sessionLoading) return <Layout><p role="status" className="sr-only">Validando sessão…</p></Layout>;
  if (!sessionUser) return <Navigate to="/" replace />;

  const isMentor = profile?.role === "MENTOR";
  const technologies = isMentor ? profile?.mentorTechnologies || [] : profile?.interests || [];

  return (
    <Layout>
      <header className="page-header public-profile-header">
        <BackButton label="Voltar" onClick={() => navigate(-1)} />
      </header>

      {error && <p role="alert">{error}</p>}
      {loading && !profile && <p role="status" className="sr-only">Carregando perfil…</p>}

      {profile && (
        <>
          <section className="card public-profile-card">
            <div className="public-profile-main">
              <div className="public-profile-identity">
                <Avatar user={profile} size="xl" className="public-profile-avatar" />
                <div className="public-profile-heading">
                  <p className="public-profile-username">@{profile.username}</p>
                  <h1 className="page-title">{profile.name}</h1>
                  <span className="status-badge">{getRoleLabel(profile.role)}</span>
                  {profile.username !== sessionUser.username && (
                    <ReportButton targetType="PROFILE" targetId={profile.username} />
                  )}
                </div>
              </div>

              {isMentor && (
                <div className="public-profile-rating">
                  {profile.evaluations > 0 ? (
                    <>
                      <StarRating value={profile.rating || 0} readOnly />
                      <strong>{Number(profile.rating).toFixed(1)} / 5.0</strong>
                      <span className="mini-meta">
                        {profile.evaluations} {profile.evaluations === 1 ? "avaliação" : "avaliações"}
                      </span>
                    </>
                  ) : (
                    <span className="soft">Ainda não recebeu avaliações.</span>
                  )}
                </div>
              )}

              <p className="public-profile-bio">
                {profile.bio || "Este usuário ainda não adicionou uma biografia."}
              </p>

              <div className="public-profile-meta">
                {profile.availability && (
                  <span>
                    <strong>Disponibilidade:</strong> {profile.availability}
                  </span>
                )}
                {isMentor && profile.contactMethod && (
                  <span>
                    <strong>Meio de contato:</strong> {profile.contactMethod}
                  </span>
                )}
                {profile.knowledgeLevel && (
                  <span>
                    <strong>Nível:</strong> {profile.knowledgeLevel}
                  </span>
                )}
                <div className="public-profile-links">
                  {profile.socialNetwork && (
                    <a
                      href={profile.socialNetwork}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn--small public-profile-link"
                    >
                      GitHub
                    </a>
                  )}
                  {profile.linkedinUrl && (
                    <a
                      href={profile.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn--small public-profile-link"
                    >
                      LinkedIn
                    </a>
                  )}
                  {isMentor && profile.calendlyUrl && (
                    <a
                      href={profile.calendlyUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn--small public-profile-link"
                    >
                      Link de agendamento
                    </a>
                  )}
                </div>
              </div>
            </div>
          </section>

          {isMentor && (
            <div className="public-profile-stats">
              <article className="card stat-card">
                <p>Mentorias concluídas</p>
                <strong>{profile.sessions}</strong>
              </article>
              <article className="card stat-card">
                <p>Avaliações recebidas</p>
                <strong>{profile.evaluations}</strong>
              </article>
              <article className="card stat-card">
                <p>Nota média</p>
                <strong>{profile.evaluations > 0 ? Number(profile.rating).toFixed(1) : "—"}</strong>
              </article>
            </div>
          )}

          <section className="card public-profile-section">
            <h2>{isMentor ? "Tecnologias que domina" : "Tecnologias de interesse"}</h2>
            {technologies.length === 0 ? (
              <p className="modal-message">Nenhuma tecnologia informada.</p>
            ) : (
              <div className="chip-list">
                {technologies.map((technology) => (
                  <span className="chip" key={technology}>
                    {technology}
                  </span>
                ))}
              </div>
            )}
          </section>

          {isMentor && (
            <section className="card public-profile-section">
              <h2>Quer agendar uma mentoria?</h2>
              <p className="page-subtitle">
                Veja os detalhes e envie uma solicitação pela página de mentoria.
              </p>
              <Link className="btn btn--primary" to="/mentors">
                Ir para mentoria
              </Link>
            </section>
          )}
        </>
      )}
    </Layout>
  );
}
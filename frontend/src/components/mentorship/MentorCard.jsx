import Button from "../ui/Button";
import Avatar from "../ui/Avatar";
import { Link } from "react-router-dom";
import StarRating from "./StarRating";

export default function MentorCard({ mentor, onSchedule }) {
  return (
    <article className="card mentor-card">
      <h2>
        <Link className="user-name-with-avatar text-link" to={`/users/${encodeURIComponent(mentor.username)}`}>
          <Avatar user={mentor} size="sm" />
          {mentor.name}
        </Link>
      </h2>
      <p className="mentor-copy">{mentor.role}</p>
      <div className="mentor-card-tags">
        {mentor.tags.length > 0 ? (
          <div className="chip-list">
            {mentor.tags.map((tag) => (
              <span className="chip" key={tag}>
                {tag}
              </span>
            ))}
          </div>
        ) : (
          <p className="mini-meta">Tecnologias ainda não informadas.</p>
        )}
      </div>
      <div className="mentor-stats">
        <div className="mentor-rating-display">
          {mentor.hasRating ? (
            <>
              <StarRating value={mentor.rating} readOnly />
              <strong>{mentor.rating.toFixed(1)} / 5.0</strong>
            </>
          ) : (
            <span className="soft">Sem avaliações ainda</span>
          )}
        </div>
        <span className="soft">
          {mentor.sessions} {mentor.sessions === 1 ? "sessão realizada" : "sessões realizadas"}
        </span>
        <span>
          Disponível: <span>{mentor.availability}</span>
        </span>
        <span>Meio de contato: {mentor.contactMethod}</span>
      </div>
      {mentor.calendlyUrl && (
        <p className="mini-meta">
          <a href={mentor.calendlyUrl} target="_blank" rel="noreferrer">
            Abrir link de agendamento
          </a>
        </p>
      )}
      <div className="mentor-card-links">
        {mentor.githubUrl && (
          <a className="btn btn--small" href={mentor.githubUrl} target="_blank" rel="noreferrer">
            GitHub
          </a>
        )}
        {mentor.linkedinUrl && (
          <a className="btn btn--small" href={mentor.linkedinUrl} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
        )}
      </div>
      <Button className="btn--primary mentor-card-cta" onClick={() => onSchedule(mentor)}>
        Agendar Sessão
      </Button>
    </article>
  );
}

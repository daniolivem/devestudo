export default function VoteButton({ count = 0, hasVoted = false, compact = false, inline = false, onClick, label = "Votar" }) {
  const classes = ["vote-button"];
  const actionLabel = hasVoted ? "Remover voto" : label;

  if (compact) classes.push("vote-button--compact");
  if (inline) classes.push("vote-button--inline");
  if (hasVoted) classes.push("vote-button--voted");

  return (
    <button
      className={classes.join(" ")}
      type="button"
      aria-label={`${actionLabel}. ${count} ${count === 1 ? "voto" : "votos"}`}
      aria-pressed={hasVoted}
      title={actionLabel}
      onClick={onClick}
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 16V4" />
        <path d="m5 9 5-5 5 5" />
      </svg>
      <span className="vote-button-count">{count}</span>
    </button>
  );
}

export function formatLastInteraction(hours) {
  if (hours === 0) {
    return "agora";
  }

  if (hours < 24) {
    return `há ${hours}h`;
  }

  const days = Math.floor(hours / 24);
  return `há ${days}d`;
}

export function formatForumDate(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "Data não informada";

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

import { useState } from "react";

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function Avatar({ user, name, photo, size = "md", className = "" }) {
  const displayName = name || user?.name || "";
  const source = photo || user?.photo || "";
  const classes = `avatar avatar--${size}${className ? ` ${className}` : ""}`;
  const [failedSource, setFailedSource] = useState(null);
  const failed = failedSource === source && Boolean(source);

  if (source && !failed) {
    return (
      <img
        className={classes}
        src={source}
        alt={displayName ? `Foto de ${displayName}` : "Foto de perfil"}
        loading="lazy"
        onError={() => setFailedSource(source)}
      />
    );
  }

  return (
    <span className={`${classes} avatar--fallback`} aria-hidden="true">
      {getInitials(displayName) || "?"}
    </span>
  );
}

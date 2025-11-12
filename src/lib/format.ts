export function formatDateTime(value: string) {
  const date = new Date(value);
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function timeSince(value: string) {
  const deltaMs = Date.now() - new Date(value).getTime();
  if (deltaMs < 0) return "just now";
  const minutes = Math.floor(deltaMs / (60 * 1000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(days / 365);
  return `${years}y ago`;
}

export function severityColor(severity: string) {
  switch (severity) {
    case "critical":
      return "bg-rose-500/10 text-rose-400 ring-1 ring-inset ring-rose-500/40";
    case "high":
      return "bg-amber-500/10 text-amber-400 ring-1 ring-inset ring-amber-500/40";
    case "medium":
      return "bg-sky-500/10 text-sky-400 ring-1 ring-inset ring-sky-500/40";
    case "low":
      return "bg-emerald-500/10 text-emerald-400 ring-1 ring-inset ring-emerald-500/40";
    default:
      return "bg-slate-500/10 text-slate-300 ring-1 ring-inset ring-slate-500/40";
  }
}

export function statusColor(status: string) {
  switch (status) {
    case "open":
      return "bg-emerald-500/10 text-emerald-300 ring-1 ring-inset ring-emerald-400/40";
    case "investigating":
      return "bg-cyan-500/10 text-cyan-300 ring-1 ring-inset ring-cyan-400/40";
    case "quarantined":
      return "bg-purple-500/10 text-purple-300 ring-1 ring-inset ring-purple-400/40";
    case "closed":
      return "bg-zinc-500/10 text-zinc-300 ring-1 ring-inset ring-zinc-400/40";
    default:
      return "bg-slate-500/10 text-slate-300 ring-1 ring-inset ring-slate-500/40";
  }
}

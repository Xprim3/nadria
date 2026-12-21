import type { OpenStatusResult } from "@/lib/open-status";

function pillLabel(state: OpenStatusResult) {
  if (state.state === "open")
    return `Heute geöffnet · ${state.open} bis ${state.close}`;
  if (state.state === "closed") return "Derzeit geschlossen";
  return "Öffnungszeiten unten ansehen";
}

function plainLabel(state: OpenStatusResult) {
  if (state.state === "open") return `Geöffnet · bis ${state.close}`;
  if (state.state === "closed") return "Geschlossen";
  return "Öffnungszeiten unbekannt";
}

const tone: Record<OpenStatusResult["state"], string> = {
  open: "bg-status-success-bg text-status-success-text ring-status-success-border/80",
  closed: "bg-status-neutral-bg text-status-neutral-text ring-status-neutral-border/60",
  unknown: "bg-status-warning-bg text-status-warning-text ring-status-warning-border/80",
};

const toneOnDark: Record<OpenStatusResult["state"], string> = {
  open: "bg-white/10 text-white ring-white/20",
  closed: "bg-brand-wine-brown/40 text-ink-subtle ring-white/15",
  unknown: "bg-brand-gold/15 text-brand-gold-soft ring-brand-gold-border/30",
};

const plainDot: Record<OpenStatusResult["state"], string> = {
  open: "bg-status-success-text",
  closed: "bg-status-danger-solid",
  unknown: "bg-ink-subtle",
};

export function OpenStatusBadge({
  status,
  onDark = false,
  variant = "pill",
  className = "",
}: {
  status: OpenStatusResult;
  onDark?: boolean;
  variant?: "pill" | "plain";
  className?: string;
}) {
  if (variant === "plain") {
    const textTone =
      status.state === "open"
        ? "text-ink"
        : status.state === "closed"
          ? "text-ink-muted"
          : "text-ink-subtle";
    return (
      <p
        className={`flex shrink-0 items-center justify-end gap-2 text-right text-sm leading-snug font-medium ${textTone} ${className}`}
      >
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${plainDot[status.state]}`}
          aria-hidden
        />
        <span className="text-pretty">{plainLabel(status)}</span>
      </p>
    );
  }

  const t = onDark ? toneOnDark[status.state] : tone[status.state];
  return (
    <p
      className={`inline-flex max-w-lg items-center rounded-full px-4 py-2 text-sm font-medium ring-1 ${t} ${className}`}
    >
      {pillLabel(status)}
    </p>
  );
}
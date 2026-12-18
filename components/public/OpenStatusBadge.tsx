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
  open: "bg-emerald-100 text-emerald-900 ring-emerald-200/80",
  closed: "bg-stone-200 text-stone-800 ring-stone-300/60",
  unknown: "bg-amber-100 text-amber-950 ring-amber-200/80",
};

const toneOnDark: Record<OpenStatusResult["state"], string> = {
  open: "bg-white/10 text-white ring-white/20",
  closed: "bg-stone-900/40 text-stone-200 ring-white/15",
  unknown: "bg-amber-400/15 text-amber-50 ring-amber-200/30",
};

const plainDot: Record<OpenStatusResult["state"], string> = {
  open: "bg-emerald-600",
  closed: "bg-rose-500",
  unknown: "bg-stone-400",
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
        ? "text-stone-800"
        : status.state === "closed"
          ? "text-stone-600"
          : "text-stone-500";
    return (
      <p
        className={`flex max-w-[10.5rem] shrink-0 items-start justify-end gap-1.5 text-right text-xs leading-snug font-medium sm:max-w-xs ${textTone} ${className}`}
      >
        <span
          className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${plainDot[status.state]}`}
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
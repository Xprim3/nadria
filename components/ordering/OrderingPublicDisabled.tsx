import Link from "next/link";

const ORDERING_DISABLED_COPY =
  "Online-Bestellung und Tischreservierung sind derzeit nicht verfügbar. Für Tischreservierungen sowie Bestellungen zur Abholung oder Lieferung erreichst du uns am besten telefonisch.";

function PhoneIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      className={className}
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106a1.125 1.125 0 0 0-1.173.417l-.97 1.294a1.125 1.125 0 0 1-1.21.393 12.035 12.035 0 0 1-7.143-7.143 1.125 1.125 0 0 1 .393-1.21l1.294-.97c.36-.27.53-.728.417-1.173L7.091 3.102A1.125 1.125 0 0 0 6 2.25H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z"
      />
    </svg>
  );
}

export function OrderingPublicDisabled({
  telHref,
  phoneDisplay,
  pauseMessage,
}: {
  telHref: string | null;
  phoneDisplay: string | null;
  /** Shown when ordering is disabled; falls back to default copy when empty. */
  pauseMessage?: string | null;
}) {
  const showCall = Boolean(telHref && phoneDisplay);
  const bodyCopy = pauseMessage?.trim() || ORDERING_DISABLED_COPY;

  return (
    <div className="ordering-storefront flex min-h-svh flex-col items-center justify-center bg-background px-4 py-16 text-center text-foreground">
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-brand-gold-ink">
        Online-Bestellung
      </p>
      <h1 className="mt-4 font-serif text-3xl font-medium text-ink sm:text-4xl">
        Derzeit nicht verfügbar
      </h1>
      <p className="mt-4 max-w-md text-base leading-relaxed text-ink-muted">
        {bodyCopy}
      </p>
      <div className="mt-8 flex w-full max-w-sm flex-col items-stretch gap-3">
        {showCall ? (
          <a
            href={telHref!}
            className="inline-flex min-h-[48px] touch-manipulation flex-col items-center justify-center gap-1 rounded-2xl bg-brand-wine-hover px-5 py-3.5 text-center font-semibold text-surface shadow-sm transition hover:bg-brand-wine-deep active:bg-brand-wine-deep sm:flex-row sm:gap-3 sm:py-3"
          >
            <span className="inline-flex items-center gap-2 text-base">
              <PhoneIcon className="h-5 w-5 shrink-0" />
              Jetzt anrufen
            </span>
            <span className="text-sm font-medium tabular-nums text-brand-gold-soft sm:text-base">
              {phoneDisplay}
            </span>
          </a>
        ) : null}
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center justify-center rounded-2xl border border-border-strong bg-surface px-5 py-3 text-sm font-semibold text-ink transition hover:bg-surface-muted"
        >
          Zur Startseite
        </Link>
      </div>
    </div>
  );
}

export { ORDERING_DISABLED_COPY };
const MARQUEE_ITEMS = [
  "Pizza",
  "Pasta",
  "Antipasti",
  "Holzofen",
  "Trier-Quint",
  "Seit 2008",
  "Familiengeführt",
] as const;

function MarqueeContent() {
  return (
    <>
      {MARQUEE_ITEMS.map((label) => (
        <span key={label} className="flex items-center gap-[2.1rem]">
          <span className="font-luxury-display text-[clamp(1.5rem,3vw,2.4rem)] italic text-luxury-dark">
            {label}
          </span>
          <span className="font-luxury-display text-[clamp(1.05rem,2vw,1.65rem)] text-luxury-dark/55">
            ✦
          </span>
        </span>
      ))}
    </>
  );
}

export function MarqueeBand() {
  return (
    <div
      className="overflow-hidden bg-[linear-gradient(90deg,#c99a5c,#e6c08a_30%,#d8ad70_60%,#efd3a5)] py-[clamp(14px,1.6vw,22px)]"
      aria-hidden
    >
      <div className="marquee-track flex w-max items-center">
        <MarqueeContent />
        <MarqueeContent />
        <MarqueeContent />
      </div>
    </div>
  );
}
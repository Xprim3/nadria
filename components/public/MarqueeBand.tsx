import { Fragment } from "react";

const MARQUEE_ITEMS = [
  "Pizza",
  "Pasta",
  "Antipasti",
  "Holzofen",
  "Trier-Quint",
  "Seit 2008",
  "Familiengeführt",
] as const;

const MARQUEE_GAP_CLASS =
  "gap-[clamp(1.35rem,2.8vw,2.1rem)]";

function MarqueeSegment({ copyIndex }: { copyIndex: number }) {
  return (
    <>
      {MARQUEE_ITEMS.map((label) => (
        <Fragment key={`${copyIndex}-${label}`}>
          <span className="marquee-word font-luxury-display text-[clamp(1.5rem,3vw,2.4rem)] leading-none italic text-luxury-dark">
            {label}
          </span>
          <span
            className="marquee-separator inline-flex shrink-0 items-center justify-center font-luxury-display text-[clamp(1.05rem,2vw,1.65rem)] leading-none text-luxury-dark/55"
            aria-hidden
          >
            ✦
          </span>
        </Fragment>
      ))}
    </>
  );
}

export function MarqueeBand() {
  return (
    <div
      id="gold-marquee"
      className="overflow-hidden bg-[linear-gradient(90deg,#c99a5c,#e6c08a_30%,#d8ad70_60%,#efd3a5)] py-[clamp(14px,1.6vw,22px)]"
      aria-hidden
    >
      <div
        className={`marquee-track flex w-max items-center ${MARQUEE_GAP_CLASS}`}
      >
        <MarqueeSegment copyIndex={0} />
        <MarqueeSegment copyIndex={1} />
        <MarqueeSegment copyIndex={2} />
      </div>
    </div>
  );
}
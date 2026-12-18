import type { SVGProps } from "react";

function strokeIcon(props: SVGProps<SVGSVGElement>) {
  return {
    fill: "none",
    viewBox: "0 0 24 24",
    stroke: "currentColor",
    strokeWidth: 1.5,
    ...props,
  };
}

/** Table reservation. */
export function IconTable(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 5.25h16.5M5.25 5.25v12M18.75 5.25v12M8.25 10.125h7.5M8.25 14.25h4.5"
      />
    </svg>
  );
}

/** Pickup / Abholung (shopping bag). */
export function IconPickup(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
      />
    </svg>
  );
}

/** Close (X). */
export function IconClose(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
    </svg>
  );
}

/** Clock / Uhrzeit. */
export function IconClock(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
      />
    </svg>
  );
}

/** Back / Zurück (chevron). */
export function IconBack(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
    </svg>
  );
}

/** Cash / Barzahlung (banknotes). */
export function IconCash(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 18.75a60.07 60.07 0 0 1 60-60h2.25a60.07 60.07 0 0 1 60 60v2.25a60.07 60.07 0 0 1-60 60h-2.25a60.07 60.07 0 0 1-60-60v-2.25Z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM6.75 10.5h10.5M6.75 13.5h10.5"
      />
    </svg>
  );
}

/** Card terminal / Kartenzahlung. */
export function IconCardTerminal(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 4.875A2.625 2.625 0 0 1 6.375 2.25h11.25A2.625 2.625 0 0 1 20.25 4.875v9.75A2.625 2.625 0 0 1 17.625 17.25H6.375A2.625 2.625 0 0 1 3.75 14.625v-9.75Z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 8.25h16.5M8.25 14.25h2.25" />
    </svg>
  );
}

/** Search / Suche. */
export function IconSearch(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
      />
    </svg>
  );
}

/** Chevron left. */
export function IconChevronLeft(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
    </svg>
  );
}

/** Chevron right. */
export function IconChevronRight(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
    </svg>
  );
}

/** Delivery / Lieferung (van). */
export function IconDelivery(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.25 18.75a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm7.5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 6.75h11.25l2.25 3.75H21v6.75h-2.25M3.75 6.75 5.25 14.25h9.75M8.25 10.5h4.5"
      />
    </svg>
  );
}
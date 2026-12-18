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
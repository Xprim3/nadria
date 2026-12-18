import type { SVGProps } from "react";
import type { OrderStatus } from "@/lib/ordering/types";

function strokeIcon(props: SVGProps<SVGSVGElement>) {
  return {
    fill: "none",
    viewBox: "0 0 24 24",
    stroke: "currentColor",
    strokeWidth: 1.5,
    ...props,
  };
}

export function IconTrackingCheck(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
    </svg>
  );
}

export function IconTrackingRefresh(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182"
      />
    </svg>
  );
}

export function IconTrackingSoundOn(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 0 1 2.25 12c0-.83.112-1.633.322-2.396.234-.847.961-1.354 1.838-1.354h2.24Z"
      />
    </svg>
  );
}

export function IconTrackingSoundOff(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6.66 4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 0 1 2.25 12c0-.83.112-1.633.322-2.396.234-.847.961-1.354 1.838-1.354h2.24Z"
      />
    </svg>
  );
}

export function IconOrderReceived(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75 11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 0 1-1.043 3.296 3.745 3.745 0 0 1-3.296 1.043 3.745 3.745 0 0 1-3.068 1.593c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 0 1-3.296-1.043 3.745 3.745 0 0 1-1.043-3.296A3.745 3.745 0 0 1 3 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 0 1 1.043-3.296 3.746 3.746 0 0 1 3.296-1.043 3.746 3.746 0 0 1 3.068-1.593c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 0 1 3.296 1.043 3.745 3.745 0 0 1 1.043 3.296A3.745 3.745 0 0 1 21 12Z"
      />
    </svg>
  );
}

export function IconOrderConfirmed(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z"
      />
    </svg>
  );
}

export function IconOrderPreparing(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.362 5.214A8.252 8.252 0 0 1 12 21 8.25 8.25 0 0 1 6.038 7.047 8.287 8.287 0 0 0 9 9.601a8.983 8.983 0 0 1 3.361-6.867 8.21 8.21 0 0 0 3 2.48Z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 18a3.75 3.75 0 0 0 .495-7.468 5.99 5.99 0 0 0-1.925 3.546 5.974 5.974 0 0 1-2.133-1A3.75 3.75 0 0 0 12 18Z"
      />
    </svg>
  );
}

export function IconOrderReady(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M20.25 7.5l-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"
      />
    </svg>
  );
}

export function IconOrderEnRoute(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.25 18.75a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm7.5 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM3.75 6.75h11.25l2.25 3.75H21v6.75h-2.25M3.75 6.75 5.25 14.25h9.75M8.25 10.5h4.5"
      />
    </svg>
  );
}

export function IconOrderCompleted(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
      />
    </svg>
  );
}

export function IconOrderCancelled(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...strokeIcon(props)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
      />
    </svg>
  );
}

export function TrackingStatusIcon({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  const props = { className };
  switch (status) {
    case "pending":
      return <IconOrderReceived {...props} />;
    case "confirmed":
      return <IconOrderConfirmed {...props} />;
    case "preparing":
      return <IconOrderPreparing {...props} />;
    case "ready":
      return <IconOrderReady {...props} />;
    case "out_for_delivery":
      return <IconOrderEnRoute {...props} />;
    case "completed":
      return <IconOrderCompleted {...props} />;
    case "cancelled":
      return <IconOrderCancelled {...props} />;
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}
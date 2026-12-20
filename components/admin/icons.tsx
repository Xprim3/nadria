import type { SVGProps } from "react";

function stroke(props: SVGProps<SVGSVGElement>) {
  return {
    fill: "none",
    viewBox: "0 0 24 24",
    stroke: "currentColor",
    strokeWidth: 1.5,
    ...props,
  };
}

export function IconDashboard(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 3.75h7.5v7.5h-7.5v-7.5Zm0 10.5h7.5v5.25h-7.5V14.25Zm10.5-10.5h7.5v3.75h-7.5V3.75Zm0 5.25h7.5v10.5h-7.5V9Z"
      />
    </svg>
  );
}

export function IconMenu(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.5 6.75h15M4.5 12h15m-15 5.25h8.25"
      />
    </svg>
  );
}

export function IconCategories(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25a2.25 2.25 0 0 1-2.25 2.25H15.75A2.25 2.25 0 0 1 13.5 8.25V6ZM3.75 15.75a2.25 2.25 0 0 1 2.25-2.25h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z"
      />
    </svg>
  );
}

export function IconClock(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
      />
    </svg>
  );
}

export function IconNotice(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.5 14.25V6a2.25 2.25 0 0 0-2.25-2.25H5.25A2.25 2.25 0 0 0 3 6v12a2.25 2.25 0 0 0 2.25 2.25h5.5m11.25-2.25v-1.5m-2.25 3.75H15"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 7.5h6M7.5 10.5h6M7.5 13.5h3" />
    </svg>
  );
}

export function IconReview(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.625 9.75h6.75m-6.75 3h4.5m-6.637 7.21c1.126.408 2.338.54 3.512.352 4.053-.648 7.275-4.043 7.838-8.109.688-4.964-3.184-9.203-8.02-9.203-4.837 0-8.709 4.24-8.021 9.203.227 1.639.92 3.123 1.94 4.34.207.247.34.557.321.878-.031.544-.132 1.112-.275 1.647a5.963 5.963 0 0 1-.44 1.057.75.75 0 0 0 .636 1.109 6.483 6.483 0 0 0 2.685-.641Z"
      />
    </svg>
  );
}

export function IconGallery(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.25 2.25m-18-3.75h.008v.008H3.75V15Zm12 0h.008v.008H15.75V15Z"
      />
    </svg>
  );
}

export function IconSettings(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.5 7.5h15M4.5 12h15M4.5 16.5h15"
      />
    </svg>
  );
}

export function IconExternal(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5M7.5 16.5 21 3m0 0h-4.5M21 3v4.5"
      />
    </svg>
  );
}

export function IconChevronRight(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m8.25 4.5 7.5 7.5-7.5 7.5"
      />
    </svg>
  );
}

export function IconChevronDown(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m19.5 8.25-7.5 7.5-7.5-7.5"
      />
    </svg>
  );
}

export function IconSales(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75H21m-18 0h18m-18 0h-1.5m1.5 0v-.75c0-.414-.336-.75-.75-.75H3m.75 0V3.75m0 0h-.375a1.125 1.125 0 0 0-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125H3.75m0 0h.375A1.125 1.125 0 0 1 5.25 6v.75m0 0v.75a.75.75 0 0 1-.75.75H3.75"
      />
    </svg>
  );
}

export function IconDelivery(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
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

export function IconOrders(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 6.75h10.5M9 12h10.5M9 17.25h10.5M4.5 6.75h.008v.008H4.5V6.75Zm0 5.25h.008v.008H4.5V12Zm0 5.25h.008v.008H4.5v-.008Z"
      />
    </svg>
  );
}

export function IconReservations(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.75 3.75h10.5a2.25 2.25 0 0 1 2.25 2.25v13.5a2.25 2.25 0 0 1-2.25 2.25H6.75a2.25 2.25 0 0 1-2.25-2.25V6a2.25 2.25 0 0 1 2.25-2.25ZM8.25 7.5h7.5M8.25 11.25h7.5M8.25 15h4.5"
      />
    </svg>
  );
}

export function IconRefresh(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182"
      />
    </svg>
  );
}

export function IconSpeakerWave(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25h-1.5a1.5 1.5 0 0 0-1.5 1.5v3.75a1.5 1.5 0 0 0 1.5 1.5h1.5l4.125 3.75H12.75V4.5L6.75 8.25Z"
      />
    </svg>
  );
}

export function IconBellAlert(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
      />
    </svg>
  );
}

export function IconArrowsExpand(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0 9 9m0-9v4.5m9-4.5h-4.5m4.5 0v4.5m0 9v-4.5m0 4.5h-4.5m4.5 0-9-9m0 9h-4.5m-4.5 0v-4.5"
      />
    </svg>
  );
}

export function IconLivePos(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 5.25h16.5v10.5H3.75V5.25ZM8.25 19.5h7.5M12 15.75v3.75"
      />
    </svg>
  );
}

export function IconCalendar(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.75 3v2.25M17.25 3v2.25M3 9.75h18M4.5 7.5h15a1.5 1.5 0 0 1 1.5 1.5v10.5a1.5 1.5 0 0 1-1.5 1.5h-15a1.5 1.5 0 0 1-1.5-1.5V9a1.5 1.5 0 0 1 1.5-1.5Z"
      />
    </svg>
  );
}

export function IconMapPin(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
      />
    </svg>
  );
}

export function IconUser(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.118a7.5 7.5 0 0 1 15 0"
      />
    </svg>
  );
}

export function IconPickup(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
      />
    </svg>
  );
}

export function IconPrint(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.75 9V3.75A2.25 2.25 0 0 1 9 1.5h6A2.25 2.25 0 0 1 17.25 3.75V9m-10.5 0h10.5m-10.5 0A2.25 2.25 0 0 0 4.5 11.25v6A2.25 2.25 0 0 0 6.75 19.5h10.5A2.25 2.25 0 0 0 19.5 17.25v-6A2.25 2.25 0 0 0 17.25 9"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 15h7.5v3.75H8.25V15Z" />
    </svg>
  );
}

export function IconPhone(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 6.75c0 8.284 6.466 15 14.25 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z"
      />
    </svg>
  );
}

export function IconXMark(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
    </svg>
  );
}

export function IconCheck(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
    </svg>
  );
}

export function IconCash(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 18.75h19.5M4.5 12.75h15m-15 3h10.5m3-6.75v3m0 0v3m0-3h3m-3 0H9"
      />
    </svg>
  );
}

export function IconCard(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 8.25h19.5M2.25 12h19.5m-16.5 6.75h13.5a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25H5.25a2.25 2.25 0 0 0-2.25 2.25v9a2.25 2.25 0 0 0 2.25 2.25Z"
      />
    </svg>
  );
}

export function IconPayPal(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7.5 8.25h7.35c2.07 0 3.15 1.08 2.7 3.15-.39 1.86-1.71 2.85-3.66 2.85H9.3m-1.8-6h-3v9h3.6c2.16 0 3.39-1.05 3.87-3.12.33-1.47.12-2.55-.66-3.3M9.3 15.75H6"
      />
    </svg>
  );
}

export function IconPromo(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...stroke(p)} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 4.5h16.5A.75.75 0 0 1 21 5.25v13.5a.75.75 0 0 1-.75.75H3.75a.75.75 0 0 1-.75-.75V5.25a.75.75 0 0 1 .75-.75Z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.25 9.75h7.5M8.25 13.5h4.5"
      />
    </svg>
  );
}

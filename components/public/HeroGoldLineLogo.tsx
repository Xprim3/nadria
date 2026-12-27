"use client";

import { cn } from "@/lib/cn";
import { useId } from "react";

/**
 * Line-art oval Adria mark (stroke only, luxury gold) for the homepage hero.
 */
export function HeroGoldLineLogo({ className }: { className?: string }) {
  const rawId = useId();
  const topArcId = `${rawId}-top-arc`;
  const bottomArcId = `${rawId}-bottom-arc`;

  return (
    <div
      className={cn("pointer-events-none text-luxury-gold", className)}
      aria-hidden
    >
      <svg
        viewBox="0 0 200 228"
        className="h-auto w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <path id={topArcId} d="M 36 70 A 64 64 0 0 1 164 70" />
          <path id={bottomArcId} d="M 46 170 A 54 54 0 0 0 154 170" />
        </defs>
        <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="100" cy="114" rx="88" ry="100" strokeWidth="1.35" />
          <ellipse
            cx="100"
            cy="114"
            rx="80"
            ry="92"
            strokeWidth="0.7"
            opacity="0.9"
          />
          <path
            d="M100 10c-6 3.5-10 8.5-11 12 2.5-1 5.5-1.5 11-1.5s8.5.5 11 1.5c-1-3.5-5-8.5-11-12Z"
            strokeWidth="1.05"
          />
          <path
            d="M89 20c3-2 7-3 11-3s8 1 11 3M100 10v9"
            strokeWidth="0.85"
            opacity="0.85"
          />
          <path
            d="M100 218c-6 3.5-10 8.5-11 12 2.5-1 5.5-1.5 11-1.5s8.5.5 11 1.5c-1-3.5-5-8.5-11-12Z"
            strokeWidth="1.05"
          />
          <path
            d="M89 208c3 2 7 3 11 3s8-1 11-3M100 218v-9"
            strokeWidth="0.85"
            opacity="0.85"
          />
          <path
            d="M54 150c14-7 28-7 42 0 8 4 16 5 24 5s16-1 24-5c14-7 28-7 42 0"
            strokeWidth="1"
          />
          <path d="M52 159h96" strokeWidth="0.85" />
          <path
            d="M54 168c16 6 32 6 48 0 8-3 16-4 24-4s16 1 24 4c16 6 32 6 48 0"
            strokeWidth="1"
          />
          <path d="M83 150v18M117 150v18" strokeWidth="0.65" opacity="0.8" />
        </g>
        <text
          fill="none"
          stroke="currentColor"
          strokeWidth="0.42"
          fontSize="6.4"
          style={{ fontFamily: "var(--font-luxury-sans)" }}
          letterSpacing="0.16em"
        >
          <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
            RISTORANTE PIZZERIA
          </textPath>
        </text>
        <text
          x="100"
          y="139"
          textAnchor="middle"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.7"
          fontSize="33"
          fontStyle="italic"
          style={{ fontFamily: "var(--font-luxury-display)" }}
        >
          Adria
        </text>
        <text
          fill="none"
          stroke="currentColor"
          strokeWidth="0.38"
          fontSize="5.4"
          style={{ fontFamily: "var(--font-luxury-sans)" }}
          letterSpacing="0.05em"
        >
          <textPath
            href={`#${bottomArcId}`}
            startOffset="50%"
            textAnchor="middle"
          >
            0651 · 96 64 588
          </textPath>
        </text>
      </svg>
    </div>
  );
}
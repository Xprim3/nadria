import { luxuryEyebrowClass } from "@/components/public/luxury/styles";
import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

export function LuxurySectionEyebrow({
  children,
  centered = false,
  className,
}: {
  children: ReactNode;
  centered?: boolean;
  className?: string;
}) {
  return (
    <p
      className={cn(
        luxuryEyebrowClass,
        centered && "justify-center after:block",
        className,
      )}
    >
      {children}
    </p>
  );
}
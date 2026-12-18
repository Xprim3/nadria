import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "danger" | "dangerSoft" | "ghost";

const variantClass: Record<Variant, string> = {
  primary:
    "border border-transparent bg-[#6e1919] text-white hover:bg-[#581313] active:bg-[#4e1010]",
  secondary:
    "border border-stone-300 bg-white text-stone-900 hover:bg-stone-50 active:bg-stone-100",
  danger: "border border-transparent bg-[#9f1239] text-white hover:bg-[#881337]",
  dangerSoft:
    "border border-rose-200 bg-[#fff1f2] text-[#9f1239] hover:bg-[#ffe4e6]",
  ghost:
    "border border-transparent bg-transparent text-stone-700 hover:bg-stone-100",
};

const sizeClass =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold touch-manipulation sm:min-h-[38px]";

export function adminButtonClass(
  variant: Variant = "secondary",
  className?: string,
) {
  return [sizeClass, variantClass[variant], className].filter(Boolean).join(" ");
}

export function AdminButton({
  variant = "secondary",
  className,
  children,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  children: ReactNode;
}) {
  return (
    <button
      type={type}
      className={adminButtonClass(variant, className)}
      {...props}
    >
      {children}
    </button>
  );
}
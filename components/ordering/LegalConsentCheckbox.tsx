import Link from "next/link";
import { cn } from "@/lib/cn";

export type LegalConsentTone = "light" | "dark";

type LegalConsentCheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  tone?: LegalConsentTone;
  className?: string;
  onRememberScroll?: () => void;
  linkClassName?: string;
  labelClassName?: string;
  checkboxClassName?: string;
};

function defaultLinkClass(tone: LegalConsentTone) {
  return tone === "dark"
    ? "text-amber-100 underline underline-offset-2"
    : "text-brand-wine underline";
}

function LegalConsentCopy({
  tone = "light",
  linkClassName,
}: Pick<LegalConsentCheckboxProps, "tone" | "linkClassName">) {
  const linkClass = linkClassName ?? defaultLinkClass(tone);

  return (
    <>
      Ich akzeptiere die{" "}
      <Link href="/agb" className={linkClass}>
        AGB
      </Link>{" "}
      und die{" "}
      <Link href="/privacy" className={cn(linkClass, "overflow-wrap-anywhere")}>
        Datenschutz{"\u00AD"}erklärung
      </Link>
      .
    </>
  );
}

export function LegalConsentCheckbox({
  checked,
  onChange,
  tone = "light",
  className,
  onRememberScroll,
  linkClassName,
  labelClassName,
  checkboxClassName,
}: LegalConsentCheckboxProps) {
  return (
    <label
      className={cn(
        "flex items-start gap-2 text-[0.6875rem] leading-snug min-[430px]:text-xs min-[430px]:leading-relaxed sm:gap-2.5",
        tone === "dark" ? "text-stone-300" : "text-ink-secondary",
        labelClassName,
        className,
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => {
          onChange(e.target.checked);
          onRememberScroll?.();
        }}
        className={cn(
          "mt-0.5 size-4 shrink-0 rounded border bg-transparent",
          tone === "dark"
            ? "border-luxury-gold/60 accent-luxury-gold"
            : "border-border-strong accent-brand-wine",
          checkboxClassName,
        )}
      />
      <span className="min-w-0 flex-1 hyphens-auto" lang="de">
        <LegalConsentCopy tone={tone} linkClassName={linkClassName} />
      </span>
    </label>
  );
}
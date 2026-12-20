"use client";

export function AdminToggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex min-h-9 min-w-10 items-center justify-center admin-focus-ring disabled:opacity-50 touch-manipulation sm:min-h-[44px] sm:min-w-[44px]"
    >
      <span
        className={[
          "relative inline-flex h-6 w-10 shrink-0 rounded-pill border transition-colors sm:h-7 sm:w-12",
          checked
            ? "border-admin-accent bg-admin-accent"
            : "border-border-strong bg-border",
        ].join(" ")}
      >
        <span
          className={[
            "absolute top-0.5 left-0.5 block h-5 w-5 rounded-full bg-surface shadow transition-transform sm:h-6 sm:w-6",
            checked ? "translate-x-4 sm:translate-x-5" : "translate-x-0",
          ].join(" ")}
        />
      </span>
    </button>
  );
}

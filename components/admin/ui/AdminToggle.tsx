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
      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center admin-focus-ring disabled:opacity-50 touch-manipulation"
    >
      <span
        className={[
          "relative inline-flex h-7 w-12 shrink-0 rounded-pill border transition-colors",
          checked
            ? "border-admin-accent bg-admin-accent"
            : "border-border-strong bg-border",
        ].join(" ")}
      >
        <span
          className={[
            "absolute top-0.5 left-0.5 block h-6 w-6 rounded-full bg-surface shadow transition-transform",
            checked ? "translate-x-5" : "translate-x-0",
          ].join(" ")}
        />
      </span>
    </button>
  );
}
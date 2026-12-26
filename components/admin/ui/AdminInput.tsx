import type { InputHTMLAttributes, ReactNode } from "react";
import {
  fieldErrorClass,
  inputClass,
} from "@/components/admin/ui/form-classes";

export function AdminInput({
  error,
  leading,
  trailing,
  className,
  id,
  "aria-describedby": ariaDescribedBy,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  error?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
}) {
  const fieldClass = [
    inputClass,
    error ? fieldErrorClass : "",
    leading ? "ps-9" : "",
    trailing ? "pe-9" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (!leading && !trailing) {
    return (
      <input
        id={id}
        className={fieldClass}
        aria-invalid={error || undefined}
        aria-describedby={ariaDescribedBy}
        {...props}
      />
    );
  }

  return (
    <div className="relative">
      {leading ? (
        <span className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-2.5 text-ink-muted">
          {leading}
        </span>
      ) : null}
      <input
        id={id}
        className={fieldClass}
        aria-invalid={error || undefined}
        aria-describedby={ariaDescribedBy}
        {...props}
      />
      {trailing ? (
        <span className="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-2.5 text-ink-muted">
          {trailing}
        </span>
      ) : null}
    </div>
  );
}
import type { ReactNode } from "react";
import { labelClass } from "@/components/admin/ui/form-classes";

export function AdminField({
  id,
  label,
  required,
  hint,
  error,
  children,
}: {
  id?: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        <span>{label}</span>
        {required ? (
          <span className="ms-1 text-status-danger-text" aria-hidden>
            *
          </span>
        ) : null}
        {required ? <span className="sr-only"> (required)</span> : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={hintId} className="text-admin-caption text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          className="text-admin-caption font-medium text-status-danger-text"
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
import type { SelectHTMLAttributes } from "react";
import {
  fieldErrorClass,
  selectChevronStyle,
  selectClass,
} from "@/components/admin/ui/form-classes";

export function AdminSelect({
  error,
  className,
  id,
  children,
  style,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { error?: boolean }) {
  return (
    <select
      id={id}
      className={[selectClass, error ? fieldErrorClass : "", className]
        .filter(Boolean)
        .join(" ")}
      style={{ ...selectChevronStyle, ...style }}
      aria-invalid={error || undefined}
      {...props}
    >
      {children}
    </select>
  );
}
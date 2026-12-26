import type { TextareaHTMLAttributes } from "react";
import {
  fieldErrorClass,
  textareaClass,
} from "@/components/admin/ui/form-classes";

export function AdminTextarea({
  error,
  className,
  id,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }) {
  return (
    <textarea
      id={id}
      className={[textareaClass, error ? fieldErrorClass : "", className]
        .filter(Boolean)
        .join(" ")}
      aria-invalid={error || undefined}
      {...props}
    />
  );
}
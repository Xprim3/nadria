import type { ReactNode } from "react";
import { labelClass } from "@/components/admin/ui/form-classes";

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className={labelClass}>
      <span>{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint ? (
        <span className="mt-1.5 block text-xs text-[#57534e]">{hint}</span>
      ) : null}
    </label>
  );
}
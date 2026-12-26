import type { ReactNode } from "react";
import { AdminField } from "@/components/admin/ui/AdminField";

/** @deprecated Use AdminField */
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
    <AdminField label={label} hint={hint}>
      {children}
    </AdminField>
  );
}
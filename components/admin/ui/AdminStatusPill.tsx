import { AdminBadge, type AdminBadgeVariant } from "@/components/admin/ui/AdminBadge";
import type { OrderStatus } from "@/lib/ordering/types";
import type { ReservationStatus } from "@/lib/reservations/types";
import { adminStatusLabel } from "@/lib/ordering/status";
import { reservationStatusLabel } from "@/lib/reservations/admin-reservations";

export type AdminStatusPillVariant =
  | "pending"
  | "confirmed"
  | "active"
  | "ready"
  | "completed"
  | "declined"
  | "cancelled"
  | "neutral";

function variantToBadge(variant: AdminStatusPillVariant): AdminBadgeVariant {
  switch (variant) {
    case "pending":
      return "warning";
    case "confirmed":
    case "active":
      return "success";
    case "ready":
    case "completed":
      return "info";
    case "declined":
    case "cancelled":
      return "danger";
    case "neutral":
      return "neutral";
    default: {
      const _exhaustive: never = variant;
      return _exhaustive;
    }
  }
}

export function orderStatusPillVariant(status: OrderStatus): AdminStatusPillVariant {
  switch (status) {
    case "pending":
      return "pending";
    case "confirmed":
    case "preparing":
      return "active";
    case "ready":
    case "out_for_delivery":
      return "ready";
    case "completed":
      return "completed";
    case "cancelled":
      return "cancelled";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

export function reservationStatusPillVariant(
  status: ReservationStatus,
): AdminStatusPillVariant {
  switch (status) {
    case "pending":
      return "pending";
    case "confirmed":
      return "confirmed";
    case "declined":
      return "declined";
    case "cancelled":
      return "cancelled";
    case "completed":
      return "completed";
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

export function AdminStatusPill({
  variant,
  label,
  className,
}: {
  variant: AdminStatusPillVariant;
  label?: string;
  className?: string;
}) {
  return (
    <AdminBadge variant={variantToBadge(variant)} className={className}>
      {label ?? variant}
    </AdminBadge>
  );
}

export function AdminOrderStatusPill({ status }: { status: OrderStatus }) {
  return (
    <AdminStatusPill
      variant={orderStatusPillVariant(status)}
      label={adminStatusLabel(status)}
    />
  );
}

export function AdminReservationStatusPill({
  status,
}: {
  status: ReservationStatus;
}) {
  return (
    <AdminStatusPill
      variant={reservationStatusPillVariant(status)}
      label={reservationStatusLabel(status)}
    />
  );
}
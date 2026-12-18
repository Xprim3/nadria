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

const toneClass: Record<AdminStatusPillVariant, string> = {
  pending: "bg-[#fef3c7] text-[#78350f]",
  confirmed: "bg-[#d1fae5] text-[#065f46]",
  active: "bg-[#d1fae5] text-[#065f46]",
  ready: "bg-[#e0f2fe] text-[#075985]",
  completed: "bg-[#e0f2fe] text-[#075985]",
  declined: "bg-[#ffe4e6] text-[#9f1239]",
  cancelled: "bg-[#ffe4e6] text-[#9f1239]",
  neutral: "bg-stone-100 text-stone-700",
};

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
    <span
      className={[
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums",
        toneClass[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {label ?? variant}
    </span>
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
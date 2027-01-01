import type { AdminReservationRow } from "./admin-reservations";
import { RESERVATION_STATUSES, type ReservationStatus } from "./types";
export const filters = ["active", "all", ...RESERVATION_STATUSES] as const;
export type Filter = (typeof filters)[number];
export type BoardQuery = {
  date: string;
  view: "queue" | "day" | "overview" | "confirmed" | "finished" | "history";
  status: Filter;
  search: string;
  page: number;
  size: 5 | 10;
};
export type BookingPage = {
  reservations: AdminReservationRow[];
  total: number;
  pendingCount: number;
  confirmedCount: number;
  finishedCount: number;
  active: number;
  guests: number;
  latest: string | null;
};
export function parseBoardQuery(params: URLSearchParams): BoardQuery | null {
  const date = params.get("date") ?? "",
    view = params.get("view"),
    status = params.get("status") ?? "active",
    search = (params.get("search") ?? "").trim(),
    page = Number(params.get("page")),
    size = Number(params.get("size"));
  if (
    !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    return null;
  if (
    (view !== "queue" &&
      view !== "day" &&
      view !== "overview" &&
      view !== "confirmed" &&
      view !== "finished" &&
      view !== "history") ||
    !filters.some((s) => s === status) ||
    search.length > 100 ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 1000000 ||
    (size !== 5 && size !== 10)
  )
    return null;
  return { date, view, status: status as Filter, search, page, size };
}
export const transitions: Record<
  ReservationStatus,
  readonly ReservationStatus[]
> = {
  pending: ["confirmed", "declined"],
  confirmed: ["completed", "cancelled"],
  declined: [],
  cancelled: [],
  completed: [],
};

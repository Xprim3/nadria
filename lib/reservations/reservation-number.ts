import { restaurantTimeZone } from "@/lib/open-status";

export function formatReservationNumber(sequence: number, at: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: restaurantTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(at);
  const y = parts.find((p) => p.type === "year")?.value ?? "";
  const mo = parts.find((p) => p.type === "month")?.value ?? "";
  const d = parts.find((p) => p.type === "day")?.value ?? "";
  const ymd = `${y}${mo}${d}`;
  const seq = String(sequence).padStart(3, "0");
  return `RES-${ymd}-${seq}`;
}
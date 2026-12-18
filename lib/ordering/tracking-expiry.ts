export const ORDER_TRACKING_TTL_HOURS = 24;

const MS_PER_HOUR = 60 * 60 * 1000;

export function orderTrackingExpiresAt(
  createdAt: string | Date,
): Date {
  const created =
    typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  return new Date(created.getTime() + ORDER_TRACKING_TTL_HOURS * MS_PER_HOUR);
}

export function isOrderTrackingExpired(
  createdAt: string | Date,
  now: Date = new Date(),
): boolean {
  return now.getTime() >= orderTrackingExpiresAt(createdAt).getTime();
}
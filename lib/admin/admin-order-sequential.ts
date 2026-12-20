/**
 * Parses the trailing daily sequence from an order number such as ADR-20261220-005.
 */
export function parseAdminOrderSequentialNumber(orderNumber: string): number | null {
  const adrMatch = orderNumber.match(/-(\d{1,})$/);
  if (!adrMatch) return null;
  const value = Number.parseInt(adrMatch[1], 10);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function formatAdminOrderSequentialLabel(
  orderNumber: string,
  chronologicalFallback?: number,
): string {
  const parsed = parseAdminOrderSequentialNumber(orderNumber);
  const sequence = parsed ?? chronologicalFallback;
  if (sequence == null || sequence < 1) return "#?";
  return `#${sequence}`;
}
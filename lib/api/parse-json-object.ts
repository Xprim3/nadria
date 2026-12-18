export function parseJsonObjectBody(
  raw: unknown,
): { ok: true; value: Record<string, unknown> } | { ok: false } {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false };
  }
  return { ok: true, value: raw as Record<string, unknown> };
}

export function readBoundedString(
  value: unknown,
  maxLength: number,
): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return undefined;
  return trimmed;
}

export function readEstimatedMinutes(value: unknown) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return undefined;
  const rounded = Math.round(parsed);
  if (rounded < 5 || rounded > 240) return undefined;
  return rounded;
}
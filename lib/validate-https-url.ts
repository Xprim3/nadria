/** Optional marketing / social URLs: empty or https only. */
export function normalizeHttpsUrlOrNull(value: string | null | undefined) {
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("URL must be a valid https link.");
  }
  if (parsed.protocol !== "https:") {
    throw new Error("URL must use https.");
  }
  return parsed.toString();
}

export function isSafeHttpsUrlForRender(value: string | null | undefined) {
  if (!value?.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}
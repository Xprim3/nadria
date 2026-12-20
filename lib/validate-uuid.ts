const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string) {
  return UUID_RE.test(value);
}

/** @alias isUuid — strict RFC-style UUID v1–v5 validation for SQL ::uuid casts. */
export function isValidUuid(value: string) {
  return isUuid(value);
}
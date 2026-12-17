export function isPostgresUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = (err as { code?: string }).code;
  if (code === "23505") return true;
  const message = String((err as { message?: string }).message ?? "");
  return message.includes("unique") && message.includes("23505");
}
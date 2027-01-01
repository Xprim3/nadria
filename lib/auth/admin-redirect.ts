/** Only allow in-app admin redirects (no open redirects). */
export function sanitizeAdminRedirect(next: unknown): string {
  if (typeof next !== "string") return "/admin";
  const value = next.trim();
  if (!value.startsWith("/admin")) return "/admin";
  if (value.startsWith("/admin/login")) return "/admin";
  if (value.includes("//") || value.includes("\\")) return "/admin";
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return "/admin";
  return value;
}
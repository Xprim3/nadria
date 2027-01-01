/** Only allow in-app admin redirects (no open redirects). */
export function sanitizeAdminRedirect(next: unknown): string {
  if (typeof next !== "string") return "/admin/pos";
  const value = next.trim();
  if (!value.startsWith("/admin")) return "/admin/pos";
  if (value.startsWith("/admin/login")) return "/admin/pos";
  if (value.includes("//") || value.includes("\\")) return "/admin/pos";
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return "/admin/pos";
  return value;
}
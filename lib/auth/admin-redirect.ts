/** Only allow in-app admin redirects (no open redirects). */
export function sanitizeAdminRedirect(next: unknown): string {
  if (typeof next !== "string") return "/admin/orders";
  const value = next.trim();
  if (!value.startsWith("/admin")) return "/admin/orders";
  if (value.startsWith("/admin/login")) return "/admin/orders";
  if (value.includes("//") || value.includes("\\")) return "/admin/orders";
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return "/admin/orders";
  return value;
}
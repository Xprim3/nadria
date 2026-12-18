const ALLOWED_AUTH_PATHS = new Set([
  "get-session",
  "sign-in/email",
  "sign-out",
  "ok",
  "error",
]);

const BLOCKED_PREFIXES = [
  "sign-up",
  "sign-in/social",
  "sign-in/oauth2",
  "sign-in/magic-link",
  "sign-in/anonymous",
  "sign-in/phone-number",
  "sign-in/username",
  "sign-in/email-otp",
  "callback",
  "organization",
  "reset-password",
  "request-password-reset",
  "verify-email",
  "change-email",
  "change-password",
  "delete-user",
  "list-sessions",
  "revoke-session",
  "revoke-sessions",
  "revoke-other-sessions",
  "link-social",
  "unlink-account",
];

export function normalizeAuthProxySubpath(pathSegments: string[] | undefined) {
  if (!pathSegments?.length) return "";
  return pathSegments.map((s) => s.trim()).filter(Boolean).join("/");
}

export function isAuthProxyPathAllowed(subpath: string, method: string) {
  const path = subpath.replace(/^\/+|\/+$/g, "");
  if (!path) return false;

  for (const blocked of BLOCKED_PREFIXES) {
    if (path === blocked || path.startsWith(`${blocked}/`)) {
      return false;
    }
  }

  if (ALLOWED_AUTH_PATHS.has(path)) {
    if (path === "get-session") return method === "GET" || method === "HEAD";
    if (path === "sign-out") {
      return method === "POST" || method === "GET";
    }
    if (path === "sign-in/email") return method === "POST";
    return method === "GET" || method === "POST";
  }

  return false;
}
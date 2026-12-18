let warnedEmptyAllowlist = false;

export function parseAdminAllowlistEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS?.trim();
  if (!raw) {
    if (!warnedEmptyAllowlist) {
      console.warn(
        "[admin] ADMIN_EMAILS is unset or empty; no users receive admin access.",
      );
      warnedEmptyAllowlist = true;
    }
    return new Set();
  }
  const emails = raw
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
  if (emails.length === 0) {
    if (!warnedEmptyAllowlist) {
      console.warn(
        "[admin] ADMIN_EMAILS is unset or empty; no users receive admin access.",
      );
      warnedEmptyAllowlist = true;
    }
    return new Set();
  }
  return new Set(emails);
}

export function isAllowlistedAdminEmail(email: string | null | undefined) {
  if (!email?.trim()) return false;
  const allowlist = parseAdminAllowlistEmails();
  if (allowlist.size === 0) return false;
  return allowlist.has(email.trim().toLowerCase());
}

export type AdminGateUser = {
  email?: string | null;
  banned?: boolean | null;
};

export function isAdminUserAllowed(user: AdminGateUser | null | undefined) {
  if (!user) return false;
  if (user.banned === true) return false;
  return isAllowlistedAdminEmail(user.email);
}
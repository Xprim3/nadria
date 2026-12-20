import { headers } from "next/headers";
import {
  NEON_AUTH_SESSION_COOKIE_NAME,
  NEON_AUTH_SESSION_DATA_COOKIE_NAME,
  parseCookieValue,
  parseSessionData,
  validateSessionData,
  type SessionData,
} from "@neon/auth/server";

const COOKIE_WRITE_FORBIDDEN =
  "Cookies can only be modified in a Server Action or Route Handler";

export function isNeonAuthCookieWriteError(error: unknown): boolean {
  return (
    error instanceof Error && error.message.includes(COOKIE_WRITE_FORBIDDEN)
  );
}

function neonAuthCookieSecret(): string | null {
  const secret = process.env.NEON_AUTH_COOKIE_SECRET?.trim();
  if (!secret || secret.length < 32) return null;
  return secret;
}

function neonAuthBaseUrl(): string | null {
  const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim();
  return baseUrl || null;
}

async function readCachedSession(
  cookieHeader: string,
  secret: string,
): Promise<SessionData | null> {
  if (!cookieHeader.includes(NEON_AUTH_SESSION_COOKIE_NAME)) return null;
  const sessionDataCookie = parseCookieValue(
    cookieHeader,
    NEON_AUTH_SESSION_DATA_COOKIE_NAME,
  );
  if (!sessionDataCookie) return null;
  const result = await validateSessionData(sessionDataCookie, secret);
  if (result.valid && result.payload) return result.payload;
  return null;
}

async function fetchSessionFromUpstream(
  cookieHeader: string,
): Promise<SessionData | null> {
  const baseUrl = neonAuthBaseUrl();
  if (!baseUrl) return null;
  const sessionToken = parseCookieValue(
    cookieHeader,
    NEON_AUTH_SESSION_COOKIE_NAME,
  );
  if (!sessionToken) return null;

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/get-session`, {
      headers: {
        Cookie: `${NEON_AUTH_SESSION_COOKIE_NAME}=${sessionToken}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    return null;
  }

  if (!response.ok) return null;
  try {
    const body: unknown = await response.json();
    return parseSessionData(body);
  } catch {
    return null;
  }
}

/**
 * Resolves the current Neon Auth session without writing cookies (safe in RSC).
 * Uses the signed session_data cache when valid; otherwise calls the auth API directly.
 */
export async function readNeonAuthSessionWithoutCookieWrites(): Promise<SessionData | null> {
  const secret = neonAuthCookieSecret();
  const baseUrl = neonAuthBaseUrl();
  if (!secret || !baseUrl) return null;

  const headerStore = await headers();
  const cookieHeader = headerStore.get("cookie") ?? "";
  if (!cookieHeader.includes(NEON_AUTH_SESSION_COOKIE_NAME)) return null;

  const cached = await readCachedSession(cookieHeader, secret);
  if (cached) return cached;

  return fetchSessionFromUpstream(cookieHeader);
}
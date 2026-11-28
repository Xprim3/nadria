import { createNeonAuth } from "@neon/auth/next/server";

const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim();
const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET?.trim();

export const auth =
  baseUrl && cookieSecret
    ? createNeonAuth({
        baseUrl,
        cookies: {
          secret: cookieSecret,
        },
      })
    : null;

export function requireAuth() {
  if (!auth) {
    throw new Error("Neon Auth is not configured.");
  }
  return auth;
}
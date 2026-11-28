import { createNeonAuth } from "@neon/auth/next/server";

const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim();
const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET?.trim();
const jwksUrl = process.env.NEON_AUTH_JWKS_URL?.trim();

export const neonAuthEnv = {
  baseUrl: baseUrl ?? null,
  jwksUrl: jwksUrl ?? null,
  cookieSecretConfigured: Boolean(cookieSecret && cookieSecret.length >= 32),
};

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
    throw new Error(
      "Neon Auth is not configured (NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET required).",
    );
  }
  return auth;
}
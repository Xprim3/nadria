import { storageRemoteHostname } from "../storage/public-urls";

export function buildContentSecurityPolicy(
  env: NodeJS.ProcessEnv = process.env,
) {
  const storageHost = storageRemoteHostname();
  const authBase = env.NEON_AUTH_BASE_URL?.trim();
  let authOrigin = "";
  if (authBase) {
    try {
      authOrigin = new URL(authBase).origin;
    } catch {
      authOrigin = "";
    }
  }

  const payPalHosts = [
    "https://www.paypal.com",
    "https://*.paypal.com",
    "https://*.paypalobjects.com",
  ];

  const imgSources = [
    "'self'",
    "data:",
    "blob:",
    "https://images.unsplash.com",
    ...payPalHosts,
  ];
  if (storageHost) {
    imgSources.push(`https://${storageHost}`);
  }

  const connectSources = ["'self'", ...payPalHosts];
  if (authOrigin) connectSources.push(authOrigin);

  // React uses eval() in development for debug stacks. Production builds do not.
  const scriptSources = ["'self'", "'unsafe-inline'", ...payPalHosts];
  if (env.NODE_ENV === "development") {
    scriptSources.push("'unsafe-eval'");
  }

  const frameSources = [
    "https://www.google.com",
    "https://maps.google.com",
    ...payPalHosts,
  ];

  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    `img-src ${imgSources.join(" ")}`,
    "font-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    `script-src ${scriptSources.join(" ")}`,
    `connect-src ${connectSources.join(" ")}`,
    "object-src 'none'",
    `frame-src ${frameSources.join(" ")}`,
  ];

  return directives.join("; ");
}
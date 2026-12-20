import { storageRemoteHostname } from "../storage/public-urls";

function payPalContentSecurityHosts(env: NodeJS.ProcessEnv): string[] {
  const payPalEnv = env.PAYPAL_ENV?.trim().toLowerCase() === "live" ? "live" : "sandbox";
  const hosts = [
    "https://www.paypal.com",
    "https://www.paypalobjects.com",
    "https://api-m.paypal.com",
  ];
  if (payPalEnv !== "live") {
    hosts.push(
      "https://www.sandbox.paypal.com",
      "https://api-m.sandbox.paypal.com",
    );
  }
  return hosts;
}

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

  const payPalHosts = payPalContentSecurityHosts(env);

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

  if (env.NODE_ENV === "production") {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}
import { storageRemoteHostname } from "../storage/public-urls";

export function generateCspNonce(): string {
  return Buffer.from(crypto.randomUUID()).toString("base64");
}

export type BuildContentSecurityPolicyOptions = {
  nonce?: string;
  env?: NodeJS.ProcessEnv;
};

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
  envOrOptions: NodeJS.ProcessEnv | BuildContentSecurityPolicyOptions = process.env,
) {
  let env: NodeJS.ProcessEnv = process.env;
  let nonce: string | undefined;
  if ("nonce" in envOrOptions || "env" in envOrOptions) {
    const options = envOrOptions as BuildContentSecurityPolicyOptions;
    env = options.env ?? process.env;
    nonce = options.nonce?.trim();
  } else {
    env = envOrOptions as NodeJS.ProcessEnv;
  }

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

  const isDev = env.NODE_ENV === "development";
  const scriptSources = ["'self'"];
  if (nonce) {
    scriptSources.push(`'nonce-${nonce}'`, "'strict-dynamic'", ...payPalHosts);
    if (isDev) {
      scriptSources.push("'unsafe-eval'");
    }
  } else if (isDev) {
    scriptSources.push("'unsafe-inline'", "'unsafe-eval'", ...payPalHosts);
  } else {
    scriptSources.push("'unsafe-inline'", ...payPalHosts);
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

export function applyNonceCspToRequest(
  requestHeaders: Headers,
  env: NodeJS.ProcessEnv = process.env,
): { nonce: string; csp: string } {
  const nonce = generateCspNonce();
  const csp = buildContentSecurityPolicy({ nonce, env });
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  return { nonce, csp };
}
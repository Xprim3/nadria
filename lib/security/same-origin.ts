function parseOriginHeader(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

/** Host value from Host / X-Forwarded-Host only (no scheme or path). */
function parseForwardedHost(headers: Headers): string | null {
  const raw =
    headers.get("x-forwarded-host")?.split(",")[0]?.trim() ??
    headers.get("host")?.trim() ??
    null;
  if (!raw) return null;

  // Reject values that could smuggle another origin (userinfo, path, scheme).
  if (/[/\\\s@]/.test(raw)) return null;

  let hostPart = raw;
  let portPart: string | undefined;
  if (raw.startsWith("[")) {
    const end = raw.indexOf("]");
    if (end === -1) return null;
    hostPart = raw.slice(0, end + 1);
    const after = raw.slice(end + 1);
    if (after.length > 0) {
      if (!after.startsWith(":")) return null;
      portPart = after.slice(1);
    }
  } else {
    const colon = raw.lastIndexOf(":");
    if (colon > -1 && raw.indexOf(":") === colon) {
      hostPart = raw.slice(0, colon);
      portPart = raw.slice(colon + 1);
    }
  }

  if (portPart !== undefined && !/^\d+$/.test(portPart)) return null;

  try {
    const probe = new URL(`http://${hostPart}${portPart ? `:${portPart}` : ""}`);
    if (probe.username || probe.password || probe.pathname !== "/") return null;
    return probe.host;
  } catch {
    return null;
  }
}

function originFromForwardedHeaders(headers: Headers): string | null {
  const host = parseForwardedHost(headers);
  if (!host) return null;

  const protoRaw = headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto =
    protoRaw === "http" || protoRaw === "https" ? protoRaw : "https";

  try {
    return new URL(`${proto}://${host}`).origin;
  } catch {
    return null;
  }
}

function addOrigin(set: Set<string>, origin: string | null): void {
  if (origin) set.add(origin);
}

function addWwwSibling(set: Set<string>, origin: string): void {
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return;
  }

  const hostname = url.hostname;
  const siblingHostname = hostname.startsWith("www.")
    ? hostname.slice(4)
    : `www.${hostname}`;

  try {
    const sibling = new URL(origin);
    sibling.hostname = siblingHostname;
    set.add(sibling.origin);
  } catch {
    // ignore invalid sibling
  }
}

function isInternalRequestHostname(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]"
  );
}

function collectAllowedOrigins(request: Request): Set<string> {
  const allowed = new Set<string>();

  let requestUrl: URL | null = null;
  try {
    requestUrl = new URL(request.url);
    allowed.add(requestUrl.origin);
  } catch {
    // ignore unparseable request URL
  }

  if (requestUrl && isInternalRequestHostname(requestUrl.hostname)) {
    addOrigin(allowed, originFromForwardedHeaders(request.headers));
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (siteUrl) {
    try {
      const siteOrigin = new URL(siteUrl).origin;
      allowed.add(siteOrigin);
      addWwwSibling(allowed, siteOrigin);
    } catch {
      // ignore invalid env URL
    }
  }

  return allowed;
}

export function verifySameOriginRequest(request: Request): boolean {
  const requestOrigin = parseOriginHeader(request.headers.get("origin"));
  if (!requestOrigin) return false;

  const allowed = collectAllowedOrigins(request);
  return allowed.has(requestOrigin);
}
import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildContentSecurityPolicy } from "@/lib/security/csp";
import {
  NEON_STORAGE_REMOTE_HOST_PATTERN,
  storageRemoteHostname,
} from "@/lib/storage/public-urls";

const appRoot = path.dirname(fileURLToPath(import.meta.url));

/** Dev only: extra hostnames/IPs allowed for HMR when not using localhost (comma-separated). Defaults to your LAN IP if unset. */
const fromEnv =
  process.env.NEXT_DEV_ALLOWED_ORIGINS?.split(/[\s,]+/)
    .map((h) => h.trim())
    .filter(Boolean) ?? [];
const devAllowedOrigins =
  fromEnv.length > 0 ? fromEnv : ["192.168.2.130"];

const storageHost = storageRemoteHostname();
const bucket = process.env.NEON_STORAGE_BUCKET?.trim() ?? "adria-images";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },
  ...(process.env.NODE_ENV === "development"
    ? { allowedDevOrigins: devAllowedOrigins }
    : {}),
  turbopack: {
    root: appRoot,
  },
  async redirects() {
    return [
      { source: "/impressum", destination: "/imprint", permanent: true },
      { source: "/datenschutz", destination: "/privacy", permanent: true },
    ];
  },
  async headers() {
    const csp = buildContentSecurityPolicy();
    const securityHeaders = [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
      {
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains; preload",
      },
      { key: "Content-Security-Policy", value: csp },
    ];
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
  images: {
    minimumCacheTTL: 31536000,
    remotePatterns: [
      {
        protocol: "https",
        hostname: NEON_STORAGE_REMOTE_HOST_PATTERN,
        pathname: `/${bucket}/**`,
      },
      ...(storageHost
        ? [
            {
              protocol: "https" as const,
              hostname: storageHost,
              pathname: `/${bucket}/**`,
            },
          ]
        : []),
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
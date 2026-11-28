import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { storageRemoteHostname } from "@/lib/storage/public-urls";

const appRoot = path.dirname(fileURLToPath(import.meta.url));

/** Dev only: extra hostnames/IPs allowed for HMR when not using localhost (comma-separated). Defaults to your LAN IP if unset. */
const fromEnv =
  process.env.NEXT_DEV_ALLOWED_ORIGINS?.split(/[\s,]+/)
    .map((h) => h.trim())
    .filter(Boolean) ?? [];
const devAllowedOrigins =
  fromEnv.length > 0 ? fromEnv : ["192.168.2.130"];

const storageHost = storageRemoteHostname();

const nextConfig: NextConfig = {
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
  images: {
    minimumCacheTTL: 31536000,
    remotePatterns: [
      ...(storageHost
        ? [
            {
              protocol: "https" as const,
              hostname: storageHost,
              pathname: "/**",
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
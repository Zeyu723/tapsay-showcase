import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

/**
 * Phones on the same Wi-Fi open the dev server by this PC's LAN IP. Next.js
 * blocks dev assets from unknown origins, so allow this machine's own private
 * IPv4 addresses (dev only — this option has no effect in production).
 */
function lanAddresses(): string[] {
  return Object.values(networkInterfaces())
    .flat()
    .filter((i) => i && i.family === "IPv4" && !i.internal)
    .map((i) => i!.address);
}

/** Uploaded merchant photos are served from Supabase Storage. */
function supabaseImageHost() {
  try {
    const host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
    return host ? [{ protocol: "https" as const, hostname: host, pathname: "/storage/v1/object/public/**" }] : [];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  // next dev would otherwise write an AGENTS.md into the repository.
  agentRules: false,
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: lanAddresses(),
  images: { remotePatterns: supabaseImageHost() },
  experimental: {
    // Photos are resized in the browser first; this leaves room for multipart overhead.
    serverActions: { bodySizeLimit: "3mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

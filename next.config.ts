import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Dev only: Spotify requires http://127.0.0.1:3000 (it rejects "localhost"), and the dev server
  // otherwise blocks its own scripts for that hostname, so the page never becomes interactive.
  allowedDevOrigins: ["127.0.0.1"],
  // Inlined into client and server at build time. Browsers compare theirs with /api/version
  // and reload after a new deploy. "dev" locally (never reloads).
  env: {
    INFOPAD_BUILD_ID: process.env.VERCEL_GIT_COMMIT_SHA ?? "dev",
  },
  experimental: {
    // Offline detection (useOffline) + retry of refreshes when the connection is back.
    useOffline: true,
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    // The Musikk tab became part of Kontroller (2026-11-29).
    return [{ source: "/musikk", destination: "/kontroller?vis=musikk", permanent: false }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // The unlock URL carries the device secret: never leak it via Referer.
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;

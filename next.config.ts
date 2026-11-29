import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content-Security-Policy without nonces: nonces need every page rendered per request, which
 * doesn't work with the static shell / partial prerendering we use (see Next's CSP guide). So
 * inline scripts are allowed ('unsafe-inline', Next needs them), but everything else is locked
 * down: scripts, data and fonts only from us, images only from us + Spotify's CDNs, no framing,
 * no plugins, forms only to us (and Google's sign-in). InfoPad never renders user-supplied HTML.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://i.scdn.co https://*.scdn.co https://*.spotifycdn.com https://lh3.googleusercontent.com",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "manifest-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
  "frame-ancestors 'none'",
].join("; ");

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
          // Never leak URLs (e.g. OAuth callbacks with codes) to other sites via Referer.
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: csp },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

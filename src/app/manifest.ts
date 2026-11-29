import type { MetadataRoute } from "next";

/**
 * PWA manifest: "Add to Home Screen" opens InfoPad without browser chrome.
 * Served without the device cookie (browsers fetch manifests without credentials), see proxy.ts.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "InfoPad",
    short_name: "InfoPad",
    description: "Avganger og vær hjemme",
    lang: "nb",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#1a1816",
    theme_color: "#1a1816",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

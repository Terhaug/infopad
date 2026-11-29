// Generates the PWA / home-screen icons in public/icons from one SVG (palette from globals.css).
// Usage: node scripts/generate-app-icons.mjs   (uses the sharp copy that ships with Next)
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";

const require = createRequire(createRequire(import.meta.url).resolve("next/package.json"));
const sharp = require("sharp");

// Warm charcoal tile, ochre sun rising over the horizon, sage + clay "info rows" (train, bus).
// `inset` keeps the motif inside the maskable safe zone (centre 80%).
const svg = (inset, rounded) => {
  const s = 512;
  const k = 1 - 2 * inset;
  const t = (v) => inset * s + v * k;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <rect width="${s}" height="${s}" rx="${rounded ? 112 : 0}" fill="#24211e"/>
  <path d="M ${t(136)} ${t(232)} A ${120 * k} ${120 * k} 0 0 1 ${t(376)} ${t(232)} Z" fill="#e3b261"/>
  <rect x="${t(96)}" y="${t(248)}" width="${320 * k}" height="${18 * k}" rx="${9 * k}" fill="#ede6db"/>
  <rect x="${t(96)}" y="${t(308)}" width="${220 * k}" height="${34 * k}" rx="${17 * k}" fill="#74896a"/>
  <rect x="${t(96)}" y="${t(366)}" width="${160 * k}" height="${34 * k}" rx="${17 * k}" fill="#b06a4c"/>
</svg>`;
};

mkdirSync("public/icons", { recursive: true });
const out = [
  ["icon-192.png", 192, svg(0, true)],
  ["icon-512.png", 512, svg(0, true)],
  ["maskable-512.png", 512, svg(0.1, false)],
  ["apple-touch-icon.png", 180, svg(0.06, false)],
];
for (const [name, size, source] of out) {
  await sharp(Buffer.from(source)).resize(size, size).png().toFile(`public/icons/${name}`);
  console.log(`public/icons/${name}`);
}

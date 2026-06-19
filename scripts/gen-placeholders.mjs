// One-off generator for the OG/social-share image. Run with:
//   node scripts/gen-placeholders.mjs
// Hero, about and gallery imagery now use real photos in public/images/ — see
// public/images/CREDITS.md. The before/after slider uses honest labeled
// placeholder blocks rendered in the component, so no car clip-art is generated.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pub = join(root, "public");
mkdirSync(pub, { recursive: true });

const write = (rel, svg) => {
  const p = join(pub, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, svg.trim() + "\n");
  console.log("wrote", rel);
};

// OG image 1200x630
write(
  "og-image.svg",
  `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0d2230"/><stop offset="1" stop-color="#0a1620"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <g transform="translate(90,210)">
    <path d="M0 60c20-30 45-30 65-10 20 20 45 20 65-5 17-20 38-23 50-11" fill="none" stroke="#38c4d6" stroke-width="10" stroke-linecap="round"/>
    <path d="M0 95c20-25 45-25 65-5 20 18 45 18 65-5 17-18 38-21 50-10" fill="none" stroke="#1fb6c9" stroke-width="10" stroke-linecap="round"/>
    <path d="M150 0l8 22 22 8-22 8-8 22-8-22-22-8 22-8z" fill="#66d4e2"/>
  </g>
  <text x="90" y="380" font-family="Poppins, Arial, sans-serif" font-size="78" font-weight="800" fill="#ffffff">DR. SHINY</text>
  <text x="92" y="430" font-family="Arial, sans-serif" font-size="26" letter-spacing="8" fill="#38c4d6">CAR WASH &amp; DETAILING</text>
  <text x="90" y="510" font-family="Poppins, Arial, sans-serif" font-size="40" font-weight="700" fill="#ffffff">We bring the <tspan fill="#38c4d6">luxury</tspan> to you</text>
  <text x="90" y="556" font-family="Arial, sans-serif" font-size="26" fill="#9fb3bf">Premium mobile detailing in Calgary, AB</text>
</svg>`
);

console.log("done");

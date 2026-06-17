// One-off generator for placeholder SVG art. Run with: node scripts/gen-placeholders.mjs
// These are honest placeholders — the client replaces gallery/ and about art with real photos.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pub = join(root, "public");
mkdirSync(join(pub, "gallery"), { recursive: true });

const write = (rel, svg) => {
  const p = join(pub, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, svg.trim() + "\n");
  console.log("wrote", rel);
};

/** Reusable sporty-car scene. `after` = vivid, glossy, sparkles; otherwise muted + grime. */
function carScene({ w = 800, h = 600, body, after, seed = 1 }) {
  const rng = (n) => ((Math.sin(seed * 9301 + n * 49297) * 233280) % 1 + 1) % 1;
  const sky = after ? ["#0d2230", "#0a1620"] : ["#1c2024", "#15171a"];
  const floor = after ? "#0a151d" : "#16181b";
  const paint = after ? body : "#5b6066";
  const paintDark = after ? shade(body, -0.35) : "#3c4045";
  const glass = after ? "#bfeef6" : "#7d8489";
  const rim = after ? "#cfe9ee" : "#6b7176";

  const droplets = Array.from({ length: after ? 26 : 6 }, (_, i) => {
    const x = Math.round(rng(i) * w);
    const y = Math.round(rng(i + 50) * h);
    const r = (rng(i + 99) * 3 + 1).toFixed(1);
    const o = after ? 0.5 : 0.18;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#9fe6f0" opacity="${o}"/>`;
  }).join("");

  const grime = after
    ? ""
    : Array.from({ length: 60 }, (_, i) => {
        const x = Math.round(rng(i + 7) * w);
        const y = Math.round(220 + rng(i + 13) * 200);
        return `<circle cx="${x}" cy="${y}" r="${(rng(i + 3) * 2 + 0.5).toFixed(
          1
        )}" fill="#2b2620" opacity="0.5"/>`;
      }).join("");

  const sparkles = after
    ? `
    <g fill="#eaffff">
      <path d="M560 250l6 16 16 6-16 6-6 16-6-16-16-6 16-6z" opacity="0.9"/>
      <path d="M280 230l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" opacity="0.8"/>
      <circle cx="640" cy="300" r="3"/><circle cx="200" cy="320" r="2.5"/>
    </g>`
    : "";

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${after ? "After" : "Before"} car detailing example">
  <defs>
    <linearGradient id="sky${seed}${after}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/>
    </linearGradient>
    <linearGradient id="body${seed}${after}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${paint}"/><stop offset="1" stop-color="${paintDark}"/>
    </linearGradient>
    <radialGradient id="glow${seed}${after}" cx="0.5" cy="0.35" r="0.7">
      <stop offset="0" stop-color="${after ? "rgba(31,182,201,0.25)" : "rgba(255,255,255,0.04)"}"/>
      <stop offset="1" stop-color="transparent"/>
    </radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#sky${seed}${after})"/>
  <rect width="${w}" height="${h}" fill="url(#glow${seed}${after})"/>
  <rect y="${h * 0.72}" width="${w}" height="${h * 0.28}" fill="${floor}"/>
  <!-- car body -->
  <g>
    <path d="M140 ${h * 0.62} C170 ${h * 0.44} 250 ${h * 0.38} 330 ${h * 0.38}
             L470 ${h * 0.38} C560 ${h * 0.38} 620 ${h * 0.46} 670 ${h * 0.6}
             L680 ${h * 0.66} L120 ${h * 0.66} Z" fill="url(#body${seed}${after})"/>
    <path d="M300 ${h * 0.4} L455 ${h * 0.4} C500 ${h * 0.4} 525 ${h * 0.45} 545 ${h * 0.52}
             L300 ${h * 0.52} Z" fill="${glass}" opacity="0.85"/>
    <path d="M300 ${h * 0.4} L300 ${h * 0.52} L250 ${h * 0.52}
             C255 ${h * 0.45} 275 ${h * 0.41} 300 ${h * 0.4} Z" fill="${glass}" opacity="0.7"/>
    <!-- shine streak -->
    ${after ? `<path d="M170 ${h * 0.5} C260 ${h * 0.42} 420 ${h * 0.42} 600 ${h * 0.52}" stroke="#dffafd" stroke-width="6" fill="none" opacity="0.45" stroke-linecap="round"/>` : ""}
    <!-- wheels -->
    <circle cx="245" cy="${h * 0.66}" r="42" fill="#0c0e10"/>
    <circle cx="245" cy="${h * 0.66}" r="20" fill="${rim}"/>
    <circle cx="560" cy="${h * 0.66}" r="42" fill="#0c0e10"/>
    <circle cx="560" cy="${h * 0.66}" r="20" fill="${rim}"/>
  </g>
  ${grime}
  ${droplets}
  ${sparkles}
  <!-- reflection -->
  <path d="M120 ${h * 0.66} L680 ${h * 0.66} L640 ${h * 0.8} L160 ${h * 0.8} Z"
        fill="${after ? body : "#4a4f55"}" opacity="${after ? 0.22 : 0.12}"/>
</svg>`;
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) + amt * 255);
  const g = clamp(((n >> 8) & 255) + amt * 255);
  const b = clamp((n & 255) + amt * 255);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));

// 3 gallery pairs in different colors
const pairs = [
  { color: "#9b1c2e", seed: 1 }, // red
  { color: "#1e5f8a", seed: 2 }, // blue
  { color: "#23303a", seed: 3 }, // graphite
];
pairs.forEach(({ color, seed }, i) => {
  write(`gallery/before-${i + 1}.svg`, carScene({ body: color, after: false, seed }));
  write(`gallery/after-${i + 1}.svg`, carScene({ body: color, after: true, seed }));
});

// About thumbnail (glossy after-shot)
write("about-detail.svg", carScene({ w: 800, h: 560, body: "#16303f", after: true, seed: 7 }));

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

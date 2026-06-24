import type { NextConfig } from "next";

// Applied to every response. The load-bearing anti-clickjacking lines are
// `X-Frame-Options: DENY` + the CSP `frame-ancestors 'none'` — they stop the
// admin portal (or any page) from being embedded in an attacker's iframe.
//
// The CSP is intentionally permissive on script/style ('unsafe-inline') because
// Next injects inline runtime scripts/styles. Tighten later with a nonce if you
// want a strict CSP (see node_modules/next/dist/docs — content-security-policy).
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "img-src 'self' data: blob: https:",
      "media-src 'self' https:",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com",
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self' data:",
      "frame-src https://challenges.cloudflare.com",
      "connect-src 'self' https://*.supabase.co https://challenges.cloudflare.com",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

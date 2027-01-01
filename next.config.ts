import type { NextConfig } from "next";

// Pages load nothing from other sites. 'unsafe-inline' is for Next's own inline
// scripts, which differ on every page, and the theme script in layout.tsx. A
// nonce would do without it, but then no page could be made in advance. Nothing
// uses onclick="" and the like, so those stay off.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  // React's debug tools need eval in dev, so only production sends the policy.
  ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: csp }] : []),
];

// Files read with fs at run time. The code hides those paths from Next, so each
// function lists what it needs here. Only search carries the model.
const ORT = "node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  serverExternalPackages: ["onnxruntime-web"],
  outputFileTracingIncludes: {
    "/api/search": ["data/text/BSB/**", "data/search/**", `${ORT}.wasm`, `${ORT}.mjs`],
    "/api/health": ["data/text/BSB/**"],
    "/api/read/**": ["data/text/**"],
    "/api/verse/**": ["data/text/BSB/**", "data/words/**", "data/xrefs/**"],
    "/api/references/**": ["data/text/BSB/**", "data/xrefs/**"],
    "/api/walkthrough/**": ["data/text/BSB/**"],
    "/api/commentary": ["data/commentary/**"],
    "/api/lexicon/**": ["data/lexicon/**", "data/text/BSB/**"],
    "/api/analytics/**": ["data/text/BSB/**", "data/search/passages.json", "data/search/map.json"],
    "/read/**": ["data/text/**", "data/og/**"],
    "/opengraph-image": ["data/og/**"],
    "/lexicon/**": ["data/lexicon/**", "data/text/BSB/**"],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The pictures of the timeline change rarely, and one visit shows many of them.
      {
        source: "/timeline/:size(s|l)/:file",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }],
      },
    ];
  },
};

export default nextConfig;

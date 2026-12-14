import type { NextConfig } from "next";

// No script-src policy on purpose: gtag, Meta Pixel, reCAPTCHA and Google
// Sign-In are inline or third-party scripts, and a nonce-based policy would
// force every page to render per request. These directives cannot break them.
const CONTENT_SECURITY_POLICY = [
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "upgrade-insecure-requests",
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
];

const NOINDEX_HEADER = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
const PRIVATE_PATHS = [
  "/admin",
  "/checkout",
  "/orders",
  "/profile",
  "/wishlist",
  "/login",
  "/register",
  "/verify-email",
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Link", value: "<https://api.961shop.com>; rel=preconnect" },
          ...SECURITY_HEADERS,
        ],
      },
      ...PRIVATE_PATHS.map((path) => ({
        source: `${path}/:rest*`,
        headers: NOINDEX_HEADER,
      })),
      {
        source: "/:file(favicon\\.svg|icon\\.jpg|placeholder-product\\.svg)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
    ];
  },
  images: {
    // Uploaded images get a new random file name on every change, so an
    // optimized copy never goes stale.
    minimumCacheTTL: 2678400,
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "8000",
        pathname: "/static/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "8001",
        pathname: "/static/**",
      },
      {
        protocol: "https",
        hostname: "api.961shop.com",
        pathname: "/static/**",
      },
      {
        protocol: "http",
        hostname: "api.961shop.com",
        pathname: "/static/**",
      },
      {
        protocol: "https",
        hostname: "hamdancomputers.com",
        pathname: "/static/**",
      },
    ],
  },
};

export default nextConfig;

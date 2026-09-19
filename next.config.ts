import type { NextConfig } from "next";
import withPWA from "@ducanh2912/next-pwa";

const isDev = process.env.NODE_ENV === "development";

/**
 * Content-Security-Policy.
 *
 * `script-src` allows 'unsafe-inline' on purpose, and it is the one directive
 * here that is weaker than it looks. Next injects its own inline bootstrap and
 * flight-data scripts into every page; the only way to hash or nonce them is to
 * generate a nonce per request in middleware, and a page rendered with a nonce
 * can no longer be served from the static prerender cache — the landing page
 * and the auth page would both become dynamic. That trade wasn't worth making
 * for an app that loads no third-party script and renders no user-supplied
 * HTML. If that ever changes, the nonce is the upgrade path.
 *
 * Everything else is strict, and the directives that actually close holes here
 * — frame-ancestors, base-uri, form-action, object-src — are exact.
 *
 * Dev needs its own relaxations: Turbopack's HMR evaluates code and talks over
 * a websocket, and upgrade-insecure-requests would break http://localhost.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  // next/font and the inline style attributes that carry category colours
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: http://localhost:*" : ""}`,
  "manifest-src 'self'",
  // the service worker next-pwa emits, and nothing else
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // frame-ancestors above already covers this for current browsers; the header
  // stays for the ones that only understand this one.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  // Only in production: pinning http://localhost to HTTPS would break every
  // other local project served from the same host.
  ...(isDev
    ? []
    : [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]),
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

// next-pwa is a webpack plugin. Applying it at all while `next dev --turbopack`
// runs produces "Webpack is configured while Turbopack is not", so it is only
// wired up for the production build — which is the only build that emits sw.js.
export default isDev
  ? nextConfig
  : withPWA({
      dest: "public",
      register: true,
    })(nextConfig);

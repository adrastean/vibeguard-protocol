# Next.js Security Headers

Add or merge this into the project's `next.config.ts` (for Next.js versions supporting TypeScript configuration). Keep any existing configuration options.

```ts
import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";
const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          ...(isProduction
            ? [
                { key: "Strict-Transport-Security", value: "max-age=31536000" },
                { key: "Content-Security-Policy-Report-Only", value: csp },
              ]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;
```

- Only enable production HSTS once the deployed site is HTTPS-only.
- The CSP is report-only initially because Next.js hydration and third-party resources may require framework-compatible per-request nonces or hashes and additional allowed origins. Configure these before switching to `Content-Security-Policy`; report-only does not block attacks.
- Verify production responses on the actual hosting platform. Headers do not replace server-side route protection.
- Keep private environment variables server-only; `NEXT_PUBLIC_` values are intentionally exposed to clients.

See [baseline headers](security-headers.md).

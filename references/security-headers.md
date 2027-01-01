# Security Headers & Baseline Config Reference

Use these baseline templates when configuring web applications. Test them against your app before enforcing them.

## Recommended HTTP Security Headers

```text
Strict-Transport-Security: max-age=31536000
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';
```

- Redirect HTTP to HTTPS and enable HSTS only when HTTPS is working. Add `includeSubDomains` or request preload only after verifying all affected hosts.
- Adapt the CSP to actual resource origins; test with `Content-Security-Policy-Report-Only` before enforcement. Use nonces or hashes for required inline scripts instead of broad exceptions.
- Adjust frame and permissions policies only for required embedding or browser features.
- Verify headers on successful responses, redirects, and error pages. These headers complement authorization, input validation, and secure cookies.

See [Next.js headers](nextjs-headers.md) or [Express & Hono security](express-hono-security.md) for framework examples.

---
name: vibeguard-protocol
description: Enforces security, reliability, performance, accessibility, SEO, and mobile UX best practices whenever an AI builds or modifies a web application or website.
---

# VibeGuard Protocol

Whenever building, refactoring, or reviewing a web application or website, strictly verify and implement the following requirements before considering the task complete.

## 1. Security & Access Control
- **Audit Environment Variables & `.gitignore`:** Ensure all secrets, API keys, and credentials are stored in environment variables, never hardcoded, and never exposed to client-side bundles. Validate required env vars at startup and ensure `.env` files are listed in `.gitignore`.
- **Protect Admin Routes:** Lock down all admin and privileged routes with strict server-side authentication and authorization checks.
- **Implement Proper Authorization:** Enforce Role-Based Access Control (RBAC) or permission checks on every protected action, not just in the UI.
- **Verify User Access:** Check resource ownership and user permissions on every request (prevent IDOR and unauthorized data access).
- **Prevent SQL / NoSQL Injection:** Always use parameterized queries, prepared statements, or safe ORM methods—never concatenate raw user input into database queries.
- **Sanitize Forms & Inputs:** Validate and sanitize all user inputs on both the client and server before processing or storing them.
- **Prevent XSS:** Escape rendered user content, avoid unsafe HTML injection (`innerHTML`, `dangerouslySetInnerHTML`), and configure Content Security Policy (CSP) headers.
- **Enforce CSRF Protection & Secure Cookies:** Set `HttpOnly`, `Secure`, and `SameSite` flags on session/auth cookies and implement CSRF protection for state-changing requests.
- **Secure Password & Session Management:** Hash passwords using `bcrypt` or `argon2` (never store plaintext) and enforce proper token/session expiration and rotation.
- **Secure API Endpoints & Webhooks:** Protect all API endpoints with authentication, schema validation, and least-privilege access. Always verify cryptographic signatures on incoming webhooks (e.g., Stripe, Clerk, payment/auth providers).
- **Add Rate Limiting:** Apply rate limiting to authentication flows, forms, and public/private API endpoints to prevent abuse and brute-force attacks.
- **Configure CORS Properly:** Restrict CORS `Access-Control-Allow-Origin` to explicit, trusted domains rather than wildcards (`*`) in production.
- **Set Security Headers & Enforce HTTPS:** Configure `Strict-Transport-Security` (HSTS), `X-Content-Type-Options: nosniff`, `X-Frame-Options` (or CSP `frame-ancestors`), and `Referrer-Policy`, and redirect HTTP traffic to HTTPS. (See `references/security-headers.md` for templates.)
- **Limit Upload Sizes:** Enforce strict maximum file size limits and validate MIME types/extensions for all file uploads.

## 2. API, Reliability & Error Handling
- **Add Comprehensive Error Handling:** Wrap async operations, routes, and components with proper error handling and error boundaries.
- **Add User-Friendly Error Messages:** Display clear, actionable error messages to users without leaking internal stack traces or sensitive system details.
- **Handle Failed Requests:** Catch network and API failures gracefully and provide fallback UI or retry options.
- **Handle API Timeouts:** Set explicit request timeouts for external and internal API calls and handle timeout states cleanly.
- **Prevent Duplicate Submissions:** Disable submit buttons during pending requests and use idempotency keys or server-side guards to prevent duplicate form submissions.
- **Add Loading States:** Show spinners, skeleton loaders, or progress indicators during asynchronous operations.
- **Add Empty States:** Design clear, helpful empty states when lists, tables, or search results return no data.
- **Enforce API Limits & Spending Caps:** Configure API usage quotas, rate ceilings, and billing/spending caps on third-party services and cloud providers.

## 3. Performance, Database & Infrastructure
- **Optimize Database Queries:** Eliminate N+1 queries, fetch only required columns, and profile slow queries.
- **Add Database Indexes:** Index frequently queried, filtered, sorted, and foreign-key columns.
- **Paginate Large Results:** Implement cursor- or offset-based pagination for all large datasets and list endpoints.
- **Cache Repeat Requests:** Cache repeated queries, static responses, and expensive computations where appropriate.
- **Compress Images:** Optimize and compress all images (use modern formats like WebP/AVIF and appropriate dimensions).
- **Compress Files & Responses:** Enable gzip/brotli compression and minify static assets.
- **Set Up Error Logging:** Implement structured error logging and tracking to capture runtime exceptions.
- **Set Up Uptime Monitoring:** Add health check endpoints and configure uptime monitoring alerts.
- **Test Simultaneous Users:** Perform concurrency/load testing to ensure stability under simultaneous user traffic.
- **Test Backup & Restore:** Verify automated backups and regularly test full data restoration procedures.

## 4. UI, Navigation & Core Pages
- **Eliminate Horizontal Scroll:** Ensure no unintended horizontal overflow exists on any page or viewport.
- **Fix Broken Buttons:** Verify every button and interactive element triggers its intended action with no dead controls.
- **Remove Unused Navigation:** Strip out placeholder, dead, or unused navigation links and routes.
- **Make Logo Clickable:** Link the brand/header logo back to the homepage.
- **Fix Footer Links:** Audit and fix all footer links so none lead to dead or placeholder targets.
- **Update Copyright Year:** Ensure the footer copyright year is current (ideally rendered dynamically).
- **Add Custom 404 Page:** Provide a styled, helpful custom 404 page with navigation back to the main site.
- **Make Contact Info Clickable:** Wrap email addresses in `mailto:` links and phone numbers in `tel:` links.
- **Remove Mock Data & Placeholders:** Strip out all hardcoded dummy arrays, `Lorem ipsum` text, and unfinished `TODO` comments before completion.
- **Include Legal & Compliance Pages:** When collecting user data or using analytics/cookies, provide Privacy Policy and Terms of Service pages and a compliant cookie consent mechanism.

## 5. Mobile Optimization
- **Optimize Every Page for Mobile:** Design and verify responsive layouts across all pages, not just the landing page.
- **Add a Mobile Menu:** Include an accessible, responsive navigation menu (e.g., hamburger/drawer) for smaller viewports.
- **Fix Mobile Overflow & Text Overflow:** Prevent containers, tables, images, and long text strings from overflowing mobile screens.
- **Increase Tap Target Sizes:** Ensure all buttons, links, and interactive controls meet a minimum tap target size of 44x44px.
- **Keep Buttons in Thumb Reach:** Position primary CTAs and navigation controls within comfortable one-handed thumb reach on mobile.
- **Simplify Mobile Forms:** Minimize form fields, use proper mobile `inputmode`/`type` attributes, and avoid cramped layouts.
- **Prevent Full-Screen Blocking Popups:** Ensure modals, banners, and popups do not cover the entire mobile screen or trap the user without an obvious close button.
- **Optimize for Slow Connections:** Lazy-load offscreen media, defer non-critical scripts, and keep initial bundle sizes small.
- **Prevent Layout Shift While Loading:** Reserve explicit width/height or aspect ratios for images, ads, and embeds so nothing jumps during page load.
- **Test Multiple Screen Sizes & Orientations:** Verify layouts across small, medium, and large viewports in both portrait and landscape modes.

## 6. Accessibility (a11y)
- **Ensure Keyboard Navigation & Focus States:** Verify all menus, forms, and modals are navigable via `Tab` and keep visible focus indicators intact.
- **Use Semantic HTML & ARIA Labels:** Use proper semantic elements (`<main>`, `<nav>`, `<button>`), provide descriptive `alt` text for images, add `aria-label` to icon-only buttons, and maintain accessible color contrast.

## 7. SEO & Metadata
- **Add Favicon:** Include a properly configured favicon (and Apple/touch icons).
- **Fix Page Titles:** Set unique, descriptive `<title>` tags for every page.
- **Add Meta Descriptions & Open Graph Tags:** Include accurate `<meta name="description">`, canonical URLs, and Open Graph tags (`og:title`, `og:description`, `og:image`) for clean link previews.
- **Add `robots.txt` & `sitemap.xml`:** Include a valid `robots.txt` and `sitemap.xml` at the site root to guide search engine indexing.

# Example Audit Report

**Fictional example only.** This illustrates VibeGuard's report format using an imaginary Next.js + Supabase notes MVP. Files, line numbers, tests, and findings below are illustrative, not results from a real application.

- **Mode:** `pre-launch-audit`
- **Scope:** A fictional notes dashboard, authenticated API, Supabase policies, and public landing page.
- **Release decision:** Block release until CRITICAL findings are resolved.

| Severity | Category | Rule | File/Line | Status | Action / Fix |
| --- | --- | --- | --- | --- | --- |
| CRITICAL | Security & Access Control | Verify Supabase RLS | supabase/migrations/001_notes.sql:12 | FAIL | Exposed notes table has no RLS. Enable it and test owner-only policies with two unrelated users. |
| CRITICAL | Security & Access Control | Prevent Client-Side Environment Leaks | .env.local:4 | FAIL | Private LLM credential uses a public prefix. Move it to an authenticated server-only route and rotate the key if exposed. |
| CRITICAL | Security & Access Control | Protect Admin Routes | app/admin/page.tsx:18 | PASS | Example server-side role check denies access to ordinary users. |
| HIGH | API, Reliability & Error Handling | Handle API Timeouts | app/api/summary/route.ts:34 | FAIL | Add a request timeout and handle provider failures without exposing internal errors. |
| HIGH | API, Reliability & Error Handling | Enforce API Limits & Spending Caps | app/api/summary/route.ts:40 | MANUAL | Confirm token cap, atomic quotas, and provider billing limits before launch. |
| MEDIUM | Performance, Database & Infrastructure | Paginate Large Results | app/dashboard/page.tsx:27 | FAIL | Replace the unbounded notes query with paginated results. |
| HIGH | Performance, Database & Infrastructure | Test Backup & Restore | Supabase project settings | MANUAL | Obtain evidence of a successful isolated restore test. |
| HIGH | UI, Navigation & Core Pages | Fix Broken Buttons | app/dashboard/page.tsx:73 | PASS | Example save, edit, and delete flows behave as expected. |
| MEDIUM | Mobile Optimization | Fix Mobile Overflow | app/dashboard/page.tsx:91 | FAIL | Make the table scroll inside its container rather than widening the viewport. |
| HIGH | Accessibility (a11y) | Use Semantic HTML & ARIA Labels | components/NoteCard.tsx:16 | FAIL | Give the icon-only delete button an accessible name. |
| MEDIUM | SEO & Metadata | Add robots.txt & sitemap.xml | app/robots.ts, app/sitemap.ts | PASS | Example sitemap lists only the public landing page. |

**Summary**

- Two unresolved CRITICAL findings: missing RLS and a potentially exposed private LLM credential.
- No fixes were applied in this example review.
- Manual steps: verify isolated RLS tests, rotate exposed credentials if necessary, confirm API spending controls, test backup/restore, and repeat the audit on the deployed application.
- All seven categories are represented for illustration. A full report would include every applicable checked rule, explain any N/A items, and record unverified checks as MANUAL.

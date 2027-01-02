# Changelog

## v1.2.1

- Fixed missed literal secrets in prefixed, snake_case, camelCase, and typed declarations, including static template literals and common unquoted config values.
- Added reason-required inline suppression for verified generic false positives; recognized secret formats and other rules remain active.
- Expanded environment checks to real `.env` variants, scanned environment templates for embedded credentials, and fixed mixed-case public environment names.
- Fixed missed HTML sink assignments and common wildcard CORS header-object declarations; ignored commented-out image tags.
- Added dependency-free regression tests and a GitHub Actions workflow that runs the tests and repository audit on pushes and pull requests.

## v1.2.0

- Expanded the working checklist to 95 rules with 30 additional security checks covering identity, tenant isolation, payments, file handling, AI tools, and deployment workflows.
- Added an agent verification workflow for allowed and denied cases, side effects, and regression tests.
- Added severity labels to every rule and checks for RLS, public environment variables, SSRF, open redirects, dependency verification, webhook replay protection, and AI/LLM API safety.
- Added execution modes and a mandatory evidence-based audit report.
- Expanded security and SEO reference templates, including Next.js, Express/Hono, Supabase, and AI API security.
- Added a zero-dependency, read-only Node.js quick audit script.
- Added a fictional sample audit report and Cursor, Claude Code, AGENTS.md, and GitHub Actions integrations.
- Added a security policy, changelog, and new-rule issue template; refreshed installation and usage documentation.

## v1.1.0

- Tagged the original seven-category checklist at `e50cf34` with Markdown escaping fixes in the README and skill instructions.

## v1.0.0

- Initial VibeGuard Protocol skill with seven production-readiness categories.
- Added baseline security headers and robots.txt guidance, README, contribution guidelines, and MIT license.

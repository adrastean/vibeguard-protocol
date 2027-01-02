# VibeGuard Protocol

[![MIT License](https://img.shields.io/badge/license-MIT-blue)](LICENSE) [![Skills CLI compatible](https://img.shields.io/badge/Skills%20CLI-compatible-brightgreen)](#quick-start)

**VibeGuard Protocol** is an AI Agent Skill designed to prevent common security vulnerabilities, production bugs, and UX/mobile oversights when AI coding assistants build or modify web applications and websites.

AI-generated apps often look great on the surface while leaving admin routes unprotected, secrets exposed, forms unsanitized, or mobile layouts broken. Drop this skill into your AI workflow to enforce a production-readiness checklist.

## Quick Start

```bash
npx skills add adrastean/vibeguard-protocol
```

Ask your agent to run a VibeGuard `quick-check`, `pre-launch-audit`, or `fix-mode`. The core instructions live in [SKILL.md](SKILL.md), including severity levels and a mandatory report format. See a [sample audit report](examples/sample-audit-report.md).

## What It Covers

The agent checklist contains **95 rules across seven categories**, including **51 security and access control checks**. The static scanner covers a smaller set of patterns. For example, checking whether a revoked user still receives live updates requires a separate test.

For a focused review, ask your agent to run a pre-launch audit using synthetic accounts, verify that denied actions leave data unchanged, and report any checks that require deployment access.

1. **Security & Access Control** - Env vars, server-side RBAC, IDOR, Supabase RLS and Firebase rules, injection, XSS, CSRF, SSRF, open redirects, secure cookies, webhook replay protection, dependency verification, CORS, security headers, upload limits, and AI API safety.
2. **API, Reliability & Error Handling** - Error boundaries, user-friendly errors, failed requests, timeouts, duplicate submission prevention, loading/empty states, and API spending caps.
3. **Performance, Database & Infrastructure** - Query optimization, indexing, pagination, caching, image/asset compression, error logging, monitoring, concurrency testing, and backup/restore verification.
4. **UI, Navigation & Core Pages** - Overflow, working controls, clean navigation, clickable logo and contact info, custom 404, copyright year, placeholders, and legal/compliance pages.
5. **Mobile Optimization** - Responsive menus, overflow, 44x44px tap target guidance, thumb-reach CTAs, simplified forms, accessible modals, slow-connection optimization, and layout shift.
6. **Accessibility (a11y)** - Keyboard navigation, visible focus, semantic HTML, alt text, accessible names, and contrast.
7. **SEO & Metadata** - Favicons, unique titles, meta descriptions, Open Graph, robots.txt, and sitemaps.

## Execution Modes

| Mode | Scope |
| --- | --- |
| `quick-check` | Critical security checks only; identify release blockers. |
| `pre-launch-audit` | All seven categories; default for a production-readiness review. |
| `fix-mode` | Audit all categories, apply safe local fixes, and report remaining manual work. |

Every mode uses the report template in [SKILL.md](SKILL.md). Findings are labeled CRITICAL, HIGH, MEDIUM, or LOW.

## Quick Audit Script

Run the zero-dependency, read-only static scanner from this repository with Node.js 18 or newer:

```bash
node scripts/quick-audit.mjs .
# Audit another project
node scripts/quick-audit.mjs /path/to/project
```

Omit the target directory to scan the current working directory. The report groups possible unignored environment files, hardcoded secrets, unsafe HTML sinks, wildcard CORS, public environment secret identifiers, and missing image alt attributes by severity.

- Exit code `1`: at least one potential CRITICAL finding; `0`: no CRITICAL findings. Invalid invocation returns `2`.
- Scans common source/config file types and environment files, skipping Markdown and other prose/asset files, symlinks, the scanner itself, and `node_modules`, `.git`, `dist`, `build`, and `.next` directories.
- Checks common root/nested `.gitignore` patterns and negation for real `.env` files, including `.env.production` and `.env.local`. Recognized templates ending in `.example`, `.sample`, `.template`, or `.dist` need not be ignored, but are scanned for literal secrets. The scanner does not check Git's index/history, global ignore rules, or every edge case in Git ignore syntax; verify with Git directly.
- Treats Stripe live publishable keys as LOW review findings rather than secret credentials and excludes common intentionally public environment identifiers. Generic key names, CORS, and HTML sinks require contextual review.
- Never prints matched secret values. Expected secret values in runtime env files are not treated as hardcoded source secrets; public variable names and ignore rules are still checked. Generic literal credentials in source/config files are checked in prefixed, snake_case, camelCase, and common typed declarations.

For a verified false positive (such as a UI translation), add a reason on the same line after the literal assignment:

```js
const labels = { password: "Password" }; // vibeguard-ignore hardcoded-secret -- UI translation, not a credential
```

Use `#` instead of `//` in supported hash-comment config/script formats. Suppressed locations are listed in the report. This only suppresses the generic literal heuristic, not recognized token formats, public environment leaks, or other rules. Do not suppress actual credentials; review each reason. JSON does not support inline comments.

### Regression tests

Run the built-in Node.js test suite after changing the scanner:

```bash
node --test scripts/quick-audit.test.mjs
node scripts/quick-audit.mjs .
```

The [repository CI workflow](.github/workflows/quick-audit.yml) runs both checks on pushes and pull requests. Tests construct synthetic fixtures in temporary directories and verify exit codes, finding locations, secret redaction, and that the scanner leaves input files unchanged.

This scanner uses heuristics, not a parser or a full security audit. Review findings and scan warnings; a clean report does not verify runtime authorization, RLS, deployment configuration, or vulnerabilities outside its checks.

## References

| Reference | Template |
| --- | --- |
| [Security headers](references/security-headers.md) | Baseline HTTP security headers |
| [Next.js headers](references/nextjs-headers.md) | `next.config.ts` security headers |
| [Express & Hono security](references/express-hono-security.md) | Headers, CORS, rate limiting, and raw-body webhook verification |
| [Supabase RLS checklist](references/supabase-rls-checklist.md) | Owner-only SQL policies and verification checklist |
| [Robots & sitemap](references/robots-and-sitemap.md) | `robots.txt` and `sitemap.xml` |
| [AI API security](references/ai-api-security.md) | Server-side LLM proxy and usage controls |

## Tool Integrations

Install the skill or copy the repository into your global or project skills directory. When using a standalone rule/snippet, keep the VibeGuard files in the location it references (or update that path).

- **Cursor / Windsurf:** Copy [vibeguard.mdc](integrations/cursor/vibeguard.mdc) into `.cursor/rules/` or reference the skill in your Windsurf rules.
- **Claude Code:** Add the [CLAUDE.md snippet](integrations/claude-md-snippet.md) to your project instructions.
- **Codex / AGENTS.md:** Add the [AGENTS.md snippet](integrations/agents-md-snippet.md) to your project instructions.
- **GitHub Actions:** Copy the [example workflow](integrations/github-action.yml) to `.github/workflows/vibeguard.yml` and ensure `scripts/quick-audit.mjs` is available at the project root. The workflow fails when the scanner finds potential CRITICAL issues.

For Claude Code / Gemini / generic agent skills, alternatively copy the skill folder to your tool's configured skills directory:

```bash
# Example: Claude Code global skill
cp -r vibeguard-protocol ~/.claude/skills/vibeguard-protocol
```

## Repository Structure

```text
vibeguard-protocol/
|-- .github/
|   |-- ISSUE_TEMPLATE/
|   |   `-- new-rule.md
|   `-- workflows/
|       `-- quick-audit.yml
|-- .gitignore
|-- CHANGELOG.md
|-- CONTRIBUTING.md
|-- LICENSE
|-- README.md
|-- SECURITY.md
|-- SKILL.md
|-- examples/
|   `-- sample-audit-report.md
|-- integrations/
|   |-- cursor/
|   |   `-- vibeguard.mdc
|   |-- agents-md-snippet.md
|   |-- claude-md-snippet.md
|   `-- github-action.yml
|-- references/
|   |-- ai-api-security.md
|   |-- express-hono-security.md
|   |-- nextjs-headers.md
|   |-- robots-and-sitemap.md
|   |-- security-headers.md
|   `-- supabase-rls-checklist.md
`-- scripts/
    |-- quick-audit.mjs
    `-- quick-audit.test.mjs
```

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on proposing security or production-readiness checks, [SECURITY.md](SECURITY.md) for reporting vulnerabilities, and [CHANGELOG.md](CHANGELOG.md) for release changes.

## License

MIT License - see [LICENSE](LICENSE) for details.

# VibeGuard Protocol

**VibeGuard Protocol** is an AI Agent Skill designed to prevent common security vulnerabilities, production bugs, and UX/mobile oversights when AI coding assistants build or modify web applications and websites.

AI-generated apps often look great on the surface while leaving admin routes unprotected, secrets exposed, forms unsanitized, or mobile layouts broken. Drop this skill into your AI workflow to enforce a production-grade checklist automatically.

## What It Covers

1. **Security & Access Control** — Env vars & `.gitignore` audits, server-side RBAC, IDOR checks, SQL/NoSQL injection prevention, XSS & CSRF protection, secure cookies, webhook signature verification, rate limiting, strict CORS, security headers, and upload limits.
2. **API, Reliability & Error Handling** — Error boundaries, user-friendly error messages, failed request & timeout handling, duplicate submission prevention, loading/empty states, and API spending caps.
3. **Performance, Database & Infrastructure** — Query optimization, DB indexing, pagination, caching, image/asset compression, error logging, uptime monitoring, concurrency testing, and backup/restore verification.
4. **UI, Navigation & Core Pages** — Zero horizontal scroll, working buttons, clean navigation, clickable logo & contact info, custom 404, dynamic copyright year, zero mock data/placeholders, and legal/compliance pages.
5. **Mobile Optimization** — Responsive menus, overflow fixes, 44x44px tap targets, thumb-reach CTAs, simplified forms, non-blocking modals, slow-connection optimization, and zero layout shift (CLS).
6. **Accessibility (a11y)** — Keyboard navigation, visible focus states, semantic HTML, `alt` text, `aria-label`s, and contrast checks.
7. **SEO & Metadata** — Favicons, unique page titles, meta descriptions, Open Graph tags, `robots.txt`, and `sitemap.xml`.

## Repository Structure

```text
vibeguard-protocol/
├── SKILL.md                        # Core AI skill instructions
├── README.md                       # Documentation & installation guide
├── LICENSE                         # MIT License
├── CONTRIBUTING.md                 # Contribution guidelines
├── .gitignore                      # Git ignore rules
└── references/
    └── security-headers.md         # Copy-paste HTTP security headers & robots.txt templates
```

## Installation

### Using `skills` CLI
```bash
npx skills add adrastean/vibeguard-protocol
```

### Claude Code / Gemini / Generic Agent Skills
Copy the `vibeguard-protocol` folder into your global or project skills directory:

```bash
# Global installation
cp -r vibeguard-protocol ~/.claude/skills/vibeguard-protocol

# Or project-level installation
mkdir -p .skills && cp -r vibeguard-protocol .skills/vibeguard-protocol
```

### Cursor / Windsurf
Reference `SKILL.md` in your `.cursor/rules/` or `.windsurfrules` file so the assistant applies the checklist before finalizing any web task.

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on proposing new security or production-readiness checks.

## License

MIT License — see [LICENSE](LICENSE) for details.

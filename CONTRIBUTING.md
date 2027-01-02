# Contributing to VibeGuard Protocol

Thank you for helping make AI-generated web apps safer and more reliable!

## How to Contribute

1. **Fork** the repository and create a new branch (`git checkout -b feat/add-check`).
2. **Keep rules actionable and concise:** Every bullet in `SKILL.md` should state *what* to verify or enforce, with a severity label and clear evidence requirements.
3. **Avoid duplicates:** Check existing sections in `SKILL.md` before adding a new rule.
4. **Verify examples:** Use real framework APIs, safe defaults, and reproducible checks. Label fictional examples clearly and never include live credentials.
5. **Test changes:** Run `node --test scripts/quick-audit.test.mjs` and `node scripts/quick-audit.mjs .`; add synthetic regression fixtures for scanner bugs and verify affected reference or integration examples.
6. **Open a Pull Request** describing what vulnerability, bug, or UX issue your addition prevents.

For suggestions, use the [new-rule issue template](.github/ISSUE_TEMPLATE/new-rule.md). For vulnerabilities in VibeGuard itself, see [SECURITY.md](SECURITY.md). Contributions are licensed under the repository's [MIT License](LICENSE).

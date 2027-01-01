# AGENTS.md Snippet

Copy the block below into your project's `AGENTS.md`. Adjust the path to your installed VibeGuard repository if needed.

```markdown
## VibeGuard Protocol

When building, refactoring, or reviewing web applications, read vibeguard-protocol/SKILL.md. Use quick-check for critical security, pre-launch-audit for a full review, and fix-mode for safe, local improvements.

Follow the selected mode's checks and severity labels. Verify server-side authorization, RLS, secret handling, dependency validity, and request/webhook/AI safety, as well as the other applicable production-readiness categories.

Run node vibeguard-protocol/scripts/quick-audit.mjs . if available. Test changes and return the mandatory Markdown report with file/line evidence, unresolved blockers, and remaining manual steps. Do not mark unverified checks as passed.
```

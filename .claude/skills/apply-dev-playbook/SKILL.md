---
name: apply-dev-playbook
description: Apply the AI Dev Playbook to the current project — scaffold or update AGENTS.md/CLAUDE.md as a lean router, wire permissions.deny and the test-output filter, set model tiering and context-reset habits, and confirm the governance gates. Use when the user says "apply the dev playbook", "set up this repo for AI agents", "optimize this project for tokens/cost", or is starting a new large codebase.
---

# Apply the AI Dev Playbook

Goal: make the current project optimal in cost (tokens), speed, and convenience for
AI coding agents, following `playbook/PLAYBOOK.md`. Vendor-neutral — the real content
goes in `AGENTS.md`; agent-specific files just point at it.

## Steps

1. **Detect the setup.** Check for an existing `AGENTS.md` / `CLAUDE.md` / `.claude/`,
   the language(s), package manager, monorepo layout, and test/build/lint commands.
   Never overwrite an existing memory file without showing the diff first.

2. **Scaffold the router memory file.** Create or trim `AGENTS.md` to < 200 lines:
   - one-line project description and stack;
   - a **routing map** (one line per top-level dir → what's there / which nested
     `AGENTS.md` to read). This is the biggest lever — ~35–55% fewer agent errors.
   - scoped build/test/lint commands (per package, not the whole suite);
   - the non-negotiables list from the playbook;
   - real gotchas only. Delete anything an agent can infer.
   Add a one-line `CLAUDE.md` that does `@AGENTS.md` (from `templates/CLAUDE.md`).

3. **Guardrails.** Copy `templates/.claude/settings.json` and adjust `permissions.deny`
   for this repo's generated/vendor/secret paths. Copy
   `templates/.claude/hooks/filter-test-output.sh` and make it executable; document in
   `AGENTS.md` that noisy test runs go through it. For guarantees that MUST hold every
   time (lint-on-edit, protected paths, tests-green), prefer **git hooks + CI** so they
   work for every agent — agent-native hooks are a bonus layer.

4. **Cost habits.** State model tiering in `AGENTS.md` ("no default flagship sessions;
   cheap model for triage/search, mid for coding, top only for hard reasoning"), cap
   thinking budget, and note `/clear` between unrelated tasks + compact at phase boundaries.

5. **Search posture.** Confirm grep-first + LSP; do **not** set up a vector index.
   If a symbol-navigation MCP (e.g. Serena) is wanted, route it through the
   supply-chain gate (step 6) first.

6. **Governance gates (before any privileged tooling).** Confirm/establish:
   instruction-file ownership + PR review; a version-pinned allowlist for MCP servers
   and skills with review for secret-leak / prompt-injection; and spend limits + usage
   attribution on a pilot before scaling subagents. See `playbook/PLAYBOOK.md` §2.8.

7. **Report.** Summarize what you created/changed, what needs a human decision
   (owner of `.claude`, allowlist contents, spend caps), and the rollout order (§3).

## Notes

- For non-Claude agents, also wire the adapter file (`.cursor/rules`,
  `.github/copilot-instructions.md`, etc.) to point at `AGENTS.md` — see `adapters/README.md`.
- Keep everything you write lean; a bloated memory file makes the agent ignore real rules.

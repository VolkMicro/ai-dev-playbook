# Adapters — wiring other AI agents

Principle: **`AGENTS.md` at the repo root holds the real content.** Each agent's native
instruction file is a thin pointer to it. Switching agents changes the adapter, not
the playbook. See `playbook/CROSS-AGENT.md` for the full concept→tool mapping.

## Claude Code
Already wired: `CLAUDE.md` does `@AGENTS.md`; `.claude/settings.json` (deny-rules,
thinking cap), `.claude/hooks/`, `.claude/skills/apply-dev-playbook`, and the
`dev-optimization-audit` workflow. Nothing else needed.

## Cursor
Create `.cursor/rules/00-playbook.mdc`:
```mdc
---
description: Project rules — see AGENTS.md
alwaysApply: true
---
Follow the rules in `AGENTS.md` at the repo root. It is the single source of truth
for how to work in this codebase (routing map, scoped commands, non-negotiables).
```
Add generated/vendor/secret paths to `.cursorignore` (mirror `permissions.deny`).

## GitHub Copilot
Create `.github/copilot-instructions.md`:
```md
Follow `AGENTS.md` at the repo root — it is the single source of truth for this
project (routing map, scoped build/test commands, and the non-negotiables).
```
Mirror deny-paths via `.copilotignore` and VS Code `files.exclude` / search excludes.

## OpenAI Codex CLI
Reads `AGENTS.md` natively — no adapter needed. Set model with `--model`; configure
sandbox/allowed paths in its config to mirror `permissions.deny`.

## Aider
Point it at the rules: `aider --read AGENTS.md`. Add `.aiderignore` for generated/
vendor/secret paths. Use `--model` / `--weak-model` for tiering.

## Enforcement that must survive any agent
Guarantees (lint-on-edit, protected paths, tests-green-before-merge) go in **git hooks
+ CI**, which every agent respects. Agent-native hooks (Claude's `.claude/hooks`) are an
extra convenience layer on top, never the only line of defense.

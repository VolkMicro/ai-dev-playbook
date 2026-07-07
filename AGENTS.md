# AGENTS.md — AI Dev Playbook (cross-agent)

> Standard instruction file read by Claude Code, Cursor, Codex, GitHub Copilot,
> Aider and others. This repo is the **single source of truth** for how we run
> AI coding agents on large projects. Vendor-neutral by design — the practices
> below apply whatever agent you use today or tomorrow.

## What this repo is

A reusable kit to make **any** new project optimal in **cost (tokens), speed, and
convenience** when built with AI coding agents. It carries:

- `playbook/PLAYBOOK.md` — the 37 practices, unanimously agreed by a 7-role audit panel.
- `playbook/CROSS-AGENT.md` — how each Claude-Code concept maps to other agents.
- `templates/` — starter files to drop into a new project.
- `bootstrap.ps1` / `bootstrap.sh` — copy templates into a target repo.
- `.claude/` — Claude Code adapter (a skill + the re-runnable audit workflow).
- `adapters/` — wiring for Cursor / Codex / Copilot / Aider.

## Core principle (read this first)

**Precise, minimal context beats loading the whole codebase into the model.**
On millions of lines, cost and quality are set by how much *relevant* code reaches
the context window and how disciplined we are about keeping it clean — not by repo size.

## The non-negotiables (apply on every project)

1. **Thin, layered memory file.** Keep this file < 200 lines: only facts an agent
   cannot infer. Put per-area specifics in nested `AGENTS.md`/`CLAUDE.md`. This file
   is a **router** ("to work on X → read `@path/AGENTS.md`"), not a dumping ground.
2. **Search, don't index everything.** grep-first over the live filesystem + LSP
   for exact symbol navigation. We do **not** build a vector/embedding index.
3. **Reset context between unrelated tasks.** `/clear` (Claude) or equivalent; compact
   at phase boundaries, not at 95% full.
4. **Cheapest model that fits the task.** No default-Opus/GPT-flagship sessions.
5. **Targeted diffs, never full-file rewrites.**
6. **Anything that must happen every time is enforced in code (hooks/CI), not prose.**
7. **Governance gates before privileged tooling.** No MCP server / skill / extension
   runs until it is on a version-pinned allowlist and reviewed. See `playbook/PLAYBOOK.md` §2.8.

## Map of this repo

| Path | Purpose |
|---|---|
| `playbook/PLAYBOOK.md` | Full adopted playbook (practices, gates, rollout, metrics) |
| `playbook/CROSS-AGENT.md` | Concept → tool mapping across agents |
| `templates/` | Files to copy into a new project |
| `bootstrap.ps1` / `bootstrap.sh` | Scaffold a new project from templates |
| `.claude/skills/apply-dev-playbook/` | "Apply the playbook here" skill (Claude Code) |
| `.claude/workflows/dev-optimization-audit.js` | Re-run the audit panel for a new project |
| `adapters/` | Non-Claude agent setup |

## Build/verify commands for THIS repo

- Lint the workflow script (syntax only): `node --check .claude/workflows/dev-optimization-audit.js`
- No build step; everything here is docs + templates + scripts.

## Conventions

- English, imperative, concise. One fact per line in memory files.
- Never commit secrets. `templates/.claude/settings.json` ships deny-rules for them.
- Changes to any instruction file (`AGENTS.md`, `CLAUDE.md`, rules, hooks) go through PR review.

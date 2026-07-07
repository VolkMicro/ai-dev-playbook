# AI Dev Playbook

A reusable, **vendor-neutral** kit for running AI coding agents on large projects so
development stays optimal in **cost (tokens), speed, and convenience**. Works across
machines and across agents (Claude Code today, Cursor / Codex / Copilot / Aider tomorrow).

It bundles two things you can reuse on every future project:

1. **The playbook** — 37 practices, unanimously agreed by a 7-role audit panel
   (developers, architect, eng-manager, product, business, DevOps, QA).
2. **The audit process** — the multi-agent workflow that produced the playbook,
   re-runnable for any new project/topic.

## Quick start on a NEW project

```bash
# 1. Get the kit (clone once per machine, or add as a submodule/subtree)
git clone <this-repo-url> ~/ai-dev-playbook

# 2. Scaffold a new project from the templates
#    Windows (PowerShell):
~/ai-dev-playbook/bootstrap.ps1 -Target C:\path\to\new-project
#    macOS/Linux:
~/ai-dev-playbook/bootstrap.sh /path/to/new-project

# 3. Open the project in your agent and say:
#    "Read AGENTS.md and apply the dev playbook to this project."
```

The bootstrap copies `AGENTS.md`, `CLAUDE.md`, and `.claude/` (settings + hooks)
into the target, then you fill in the project-specific routing.

## Reuse across different AI agents

Everything real lives in **`AGENTS.md`** — the widest-supported cross-agent standard.
Each agent's native file just points at it. See `playbook/CROSS-AGENT.md` for the
concept→tool mapping and `adapters/README.md` for per-agent setup.

Because the source of truth is plain Markdown + plain scripts in **git**, it is not
tied to any one AI. Switching vendors = changing the thin adapter, not the playbook.

## Re-run the audit for a new project (Claude Code)

```
Workflow({ name: 'dev-optimization-audit',
           args: { topic: 'a 2M-LOC Go monorepo, team of 20', language: 'English' } })
```

It re-researches the web, re-runs the 7-role panel, and writes a fresh consensus
playbook tailored to that project. (The workflow script also runs standalone —
see `.claude/workflows/dev-optimization-audit.js`.)

## Layout

```
AGENTS.md                     cross-agent hub (the router + non-negotiables)
CLAUDE.md                     thin, imports AGENTS.md
playbook/
  PLAYBOOK.md                 full adopted playbook
  CROSS-AGENT.md              concept → tool mapping
templates/                    files to copy into a new project
  AGENTS.md                   starter memory file for the new project
  .claude/settings.json       deny-rules, model tiering, hook wiring
  .claude/hooks/…             test-output filter (shows every FAIL/ERROR)
adapters/README.md            Cursor / Codex / Copilot / Aider setup
bootstrap.ps1 / bootstrap.sh  scaffold a target project
.claude/
  skills/apply-dev-playbook/  "apply the playbook here" (Claude Code)
  workflows/…                 re-runnable audit panel
```

## Keeping it current

The playbook is a living document. When a practice proves out (or fails) on a real
project, update `playbook/PLAYBOOK.md` via PR, bump the date, and note the evidence.
Re-run the audit workflow when the toolchain shifts materially.

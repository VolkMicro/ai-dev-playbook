# AGENTS.md

> Starter memory file for a new project, pre-wired to the AI Dev Playbook.
> Keep this file < 200 lines. One fact per line. Only what an agent cannot infer.
> Fill in the TODOs, delete the guidance comments, commit.

## Project

- **What it is:** TODO one line.
- **Stack:** TODO languages / frameworks / package manager.
- **Layout (one line per top-level dir — this is the router):**
  - `TODO/` → what lives here; read `TODO/AGENTS.md` before working in it.

## Build / test / lint (scoped — never run the whole monorepo suite by default)

- Install: `TODO`
- Test one package: `TODO`
- Lint: `TODO`
- Wrap noisy test runs so failures stay visible but logs don't flood context:
  `.claude/hooks/filter-test-output.sh <your test command>`

## Non-negotiables (from the playbook)

1. Precise, minimal context — don't load the whole codebase; grep + LSP to find things.
2. `/clear` (or your agent's reset) between unrelated tasks; compact at phase boundaries.
3. Cheapest capable model per task — no default flagship-model sessions.
4. Targeted diffs, never full-file rewrites.
5. Explore → Plan → Code for non-trivial work; skip the plan for one-line diffs.
6. No MCP server / skill / extension until it's on the allowlist and PR-reviewed.
7. Enforced guarantees live in git hooks + CI, not in prose here.

## Gotchas / non-obvious facts

- TODO: env quirks, required services, things that differ from defaults.

## Conventions

- TODO: commit message style, branch naming, code style entrypoint.

---
Reference: full practices in `playbook/PLAYBOOK.md` of the ai-dev-playbook kit.

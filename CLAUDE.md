# CLAUDE.md

This project uses a single, cross-agent source of truth. Read it:

@AGENTS.md

Everything for Claude Code is in `AGENTS.md` and `playbook/`. This thin file exists
only so Claude Code picks up the same instructions as every other agent — do not
duplicate content here.

Claude-specific extras:
- Skill: `.claude/skills/apply-dev-playbook/` — say "apply the dev playbook to this project".
- Workflow: run the audit panel with `Workflow({ name: 'dev-optimization-audit', args: { topic: '<your project>', language: 'Russian' } })`.

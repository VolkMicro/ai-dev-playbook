# Cross-agent mapping

The playbook was written in Claude Code terms. The **practices are vendor-neutral** —
only the mechanism names differ. Use this table to apply them with any agent.

| Concept in PLAYBOOK.md | Claude Code | Cursor | GitHub Copilot | OpenAI Codex CLI | Aider |
|---|---|---|---|---|---|
| Project memory / instructions | `CLAUDE.md` (+ `@import`) | `.cursor/rules/*.mdc`, `AGENTS.md` | `.github/copilot-instructions.md` | `AGENTS.md` | `CONVENTIONS.md` (`--read`) |
| Nested / path-scoped rules | nested `CLAUDE.md`, `.claude/rules` (`paths:`) | `.cursor/rules` with globs | path-scoped instruction files | nested `AGENTS.md` | per-dir convention files |
| Reset context | `/clear` | New Chat / new composer | new session | new session | `/clear`, `/reset` |
| Compact/summarize context | `/compact <focus>` | summarize + new chat | new session | `/compact` (where available) | `/tokens` + `/clear` |
| Subagents / delegation | Task tool, `.claude/agents` | background/parallel composers | — (manual) | sub-tasks | multiple sessions |
| Deny reading paths | `permissions.deny` in settings.json | `.cursorignore` | `.copilotignore` (+ VS Code excludes) | sandbox config | `.aiderignore` |
| Deterministic guarantees | hooks (`.claude/settings.json`) | — (use git hooks / CI) | — (use git hooks / CI) | — (use git hooks / CI) | git pre-commit |
| Symbol navigation (LSP) | LSP plugin / Serena MCP | built-in LSP | built-in LSP | LSP MCP | ctags / repo map |
| External tools | MCP servers | MCP / extensions | extensions | MCP | shell commands |
| Model tiering | `/model`, per-subagent `model:` | model picker | model picker | `--model` | `--model` / `--weak-model` |
| Prompt caching | automatic | provider-dependent | provider-dependent | automatic (Anthropic/OpenAI) | provider-dependent |

## Portability rules of thumb

- **Keep the real content in `AGENTS.md`** at repo root — the widest-supported standard.
  Point each agent's native file at it (a one-line `CLAUDE.md` that imports it; a
  `.cursor/rules` entry that references it; etc.). One source, many adapters.
- **Practices that need enforcement** (lint-on-edit, protected paths, tests-must-pass)
  belong in **git hooks + CI**, which every agent respects, not in agent-specific hooks.
  Agent-native hooks (Claude) are a bonus layer on top, not the guarantee.
- **grep + LSP** are universal; a vector index is a per-tool lock-in — avoid it.

See `adapters/README.md` for concrete setup snippets per agent.

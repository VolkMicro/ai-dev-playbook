export const meta = {
  name: 'dev-optimization-audit',
  description: 'Research token-economy/large-codebase techniques for AI coding agents, then run a unanimous stakeholder audit panel to pick what to adopt. Reusable: pass args.topic and args.language.',
  whenToUse: 'Starting a new large project and want an evidence-based, consensus-agreed set of AI-agent dev practices. Pass args:{topic, language}.',
  phases: [
    { title: 'Research', detail: 'parallel web-search agents across research angles' },
    { title: 'Catalog', detail: 'dedupe findings into a rated technique catalog' },
    { title: 'Audit', detail: 'one stakeholder persona per role evaluates the catalog' },
    { title: 'Consensus', detail: 'rounds of veto-voting until unanimous agreement' },
    { title: 'Playbook', detail: 'synthesize the adopted playbook' },
  ],
}

// ---------- Reusable parameters (pass via Workflow `args`) ----------
// args.topic     — one line describing the project this audit is for
// args.language  — language for the final playbook (default: Russian)
// Example: Workflow({ name: 'dev-optimization-audit', args: { topic: 'a 2M-LOC Go monorepo, team of 20', language: 'English' } })
const TOPIC = (args && args.topic) || 'a very large software project (millions of lines of code)'
const OUT_LANG = (args && args.language) || 'Russian'

// ---------- Phase 1: Research ----------
phase('Research')

const RESEARCH_ANGLES = [
  { key: 'claude-code-context', prompt: 'Claude Code features for working with LARGE codebases and controlling context: CLAUDE.md memory files, /compact, /clear, context window management, auto-compaction, subagents/Task tool, plan mode, output styles, hooks, .claudeignore. What are the documented and community best practices? Search anthropic docs, Claude Code docs, GitHub, blogs, Reddit, HN.' },
  { key: 'token-cost-optimization', prompt: 'Token cost optimization for LLM coding agents: prompt caching (Anthropic prompt caching, cache_control, 5-min TTL), batch API, model routing/tiering (Haiku vs Sonnet vs Opus), cheaper models for cheap tasks, minimizing re-sending context, message pruning. Concrete techniques and reported savings. Search Anthropic docs and engineering blogs.' },
  { key: 'codebase-indexing-rag', prompt: 'Retrieval and indexing for giant codebases with AI agents so the model does NOT hold millions of lines in context: semantic code search, embeddings, vector DB code indexing, repo maps (aider repo map), ctags, tree-sitter, LSP-based navigation, grep-first strategies. Tools like Cursor, Aider, Sourcegraph Cody, Continue. What works, tradeoffs.' },
  { key: 'agent-orchestration-patterns', prompt: 'Agentic orchestration patterns for large software projects: subagent/multi-agent decomposition, planner-executor, map-reduce over files, worktree isolation, spec-driven development, task decomposition to keep each agent context small. Anthropic multi-agent research, Claude Code subagents, community patterns.' },
  { key: 'mcp-and-tools', prompt: 'MCP servers and external tools that reduce token usage and help agents navigate huge repos: filesystem/code-search MCP servers, LSP MCP, Serena, semantic search MCP, git MCP. How MCP offloads work from the context window. Search MCP registry, GitHub, docs.' },
  { key: 'repo-conventions-docs', prompt: 'Repository conventions that make AI agents efficient on large monorepos: CLAUDE.md/AGENTS.md structure, per-directory docs, architecture maps, module boundaries, keeping files small, monorepo layout, code ownership docs, ADRs. What structure minimizes how much an agent must read. Community and Anthropic guidance.' },
  { key: 'prompting-token-frugal', prompt: 'Token-frugal prompting techniques for coding agents: concise system prompts, structured output, avoiding re-reading files, targeted diffs vs full-file rewrites, asking for line ranges, disabling verbose thinking when not needed, reusing summaries, session handoff/summaries. Practical prompt engineering for cost.' },
  { key: 'community-real-world', prompt: 'Real-world reports from teams using Claude Code / AI coding agents on very large codebases: what actually saved money and time, what failed, cost blowups, context rot, lessons learned. Search HN, Reddit r/ClaudeAI, engineering blogs, X/Twitter threads, 2024-2026.' },
]

const rawFindings = (await parallel(RESEARCH_ANGLES.map(a => () =>
  agent(
    `You are a research analyst. Use WebSearch and WebFetch (load them via ToolSearch: "select:WebSearch,WebFetch" first) to research this angle thoroughly. Run several distinct searches, open the most authoritative sources, and extract CONCRETE, actionable techniques (not vague advice). Prefer primary sources (Anthropic/Claude Code docs) and credible engineering write-ups.\n\nANGLE: ${a.prompt}\n\nFor each technique give: a short name, a category, a 1-3 sentence description of HOW to apply it, its token/cost impact, its adoption effort, and source URLs. Aim for 5-12 solid techniques.`,
    { label: `research:${a.key}`, phase: 'Research', schema: {
      type: 'object', additionalProperties: false,
      properties: {
        techniques: { type: 'array', items: {
          type: 'object', additionalProperties: false,
          properties: {
            name: { type: 'string' },
            category: { type: 'string' },
            description: { type: 'string' },
            tokenCostImpact: { type: 'string' },
            adoptionEffort: { type: 'string' },
            sources: { type: 'array', items: { type: 'string' } },
          },
          required: ['name', 'category', 'description', 'tokenCostImpact', 'adoptionEffort'],
        } },
      },
      required: ['techniques'],
    } }
  )
))).filter(Boolean)

const allTechniques = rawFindings.flatMap(r => r.techniques)
log(`Research done: ${allTechniques.length} raw techniques across ${rawFindings.length} angles`)

// ---------- Phase 2: Catalog ----------
phase('Catalog')

const catalog = await agent(
  `You are a technical editor. Below is a raw list of ${allTechniques.length} techniques for working with giant codebases and saving tokens in Claude Code / AI coding agents, gathered from web research.\n\nDeduplicate and merge near-duplicates, group into coherent categories, and produce a clean CATALOG. For each entry, rate costSavings, speedImpact, and convenience each as one of: high / medium / low. Assign a stable short id (kebab-case). Keep the best sources.\n\nRAW TECHNIQUES (JSON):\n${JSON.stringify(allTechniques)}`,
  { label: 'catalog:synthesize', phase: 'Catalog', schema: {
    type: 'object', additionalProperties: false,
    properties: {
      entries: { type: 'array', items: {
        type: 'object', additionalProperties: false,
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          category: { type: 'string' },
          description: { type: 'string' },
          costSavings: { type: 'string', enum: ['high', 'medium', 'low'] },
          speedImpact: { type: 'string', enum: ['high', 'medium', 'low'] },
          convenience: { type: 'string', enum: ['high', 'medium', 'low'] },
          adoptionEffort: { type: 'string' },
          sources: { type: 'array', items: { type: 'string' } },
        },
        required: ['id', 'name', 'category', 'description', 'costSavings', 'speedImpact', 'convenience', 'adoptionEffort'],
      } },
    },
    required: ['entries'],
  } }
)
log(`Catalog: ${catalog.entries.length} distinct techniques`)
const catalogJson = JSON.stringify(catalog.entries)

// ---------- Phase 3: Audit (per-persona positions) ----------
phase('Audit')

const PERSONAS = [
  { role: 'Senior Developer', lens: 'day-to-day coding ergonomics, cognitive load, does it actually help me ship code without fighting the tool' },
  { role: 'Software Architect', lens: 'scalability to millions of LOC, context/retrieval architecture, module boundaries, long-term maintainability, avoiding lock-in' },
  { role: 'Engineering Manager / Delivery', lens: 'team velocity, adoption cost, onboarding, consistency across the team, measurable throughput' },
  { role: 'Product Owner', lens: 'feature throughput, time-to-market, predictability of delivery, minimal process overhead' },
  { role: 'Business / Finance', lens: 'total token/API spend, ROI, cost predictability, avoiding runaway costs at scale' },
  { role: 'DevOps / Platform', lens: 'CI integration, MCP/tooling infrastructure, security, reproducibility, maintenance burden of the tooling itself' },
  { role: 'QA / Quality', lens: 'correctness, regression risk of AI-heavy workflows, verifiability, hallucination/context-rot risk' },
]

const positions = (await parallel(PERSONAS.map(p => () =>
  agent(
    `You are the ${p.role} on a software team working on: ${TOPIC}. Evaluate the technique catalog below STRICTLY through your lens: ${p.lens}.\n\nReturn: which techniques you want to ADOPT (by id), which you REJECT (by id, with reason), your non-negotiable MUST-HAVES, and your key CONCERNS. Be opinionated and specific to your role — you will have veto power in the consensus round.\n\nCATALOG (JSON):\n${catalogJson}`,
    { label: `audit:${p.role}`, phase: 'Audit', schema: {
      type: 'object', additionalProperties: false,
      properties: {
        role: { type: 'string' },
        adopt: { type: 'array', items: { type: 'string' } },
        reject: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { id: { type: 'string' }, reason: { type: 'string' } }, required: ['id', 'reason'] } },
        mustHave: { type: 'array', items: { type: 'string' } },
        concerns: { type: 'array', items: { type: 'string' } },
      },
      required: ['role', 'adopt', 'reject', 'mustHave', 'concerns'],
    } }
  )
))).filter(Boolean)
log(`Audit: ${positions.length} stakeholder positions collected`)

// ---------- Phase 4: Consensus (veto rounds) ----------
phase('Consensus')

const PROPOSAL_SCHEMA = {
  type: 'object', additionalProperties: false,
  properties: {
    proposal: { type: 'array', items: {
      type: 'object', additionalProperties: false,
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        rationale: { type: 'string' },
        addressesConcerns: { type: 'string' },
      },
      required: ['id', 'name', 'rationale'],
    } },
    droppedWithReason: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { id: { type: 'string' }, reason: { type: 'string' } }, required: ['id', 'reason'] } },
    openIssues: { type: 'array', items: { type: 'string' } },
  },
  required: ['proposal', 'openIssues'],
}

const VOTE_SCHEMA = {
  type: 'object', additionalProperties: false,
  properties: {
    role: { type: 'string' },
    approve: { type: 'boolean' },
    vetoes: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { id: { type: 'string' }, reason: { type: 'string' }, requiredChange: { type: 'string' } }, required: ['id', 'reason', 'requiredChange'] } },
    missingMustHaves: { type: 'array', items: { type: 'string' } },
    comments: { type: 'string' },
  },
  required: ['role', 'approve', 'vetoes'],
}

let proposal = await agent(
  `You are the neutral MODERATOR of a stakeholder audit. Below are the individual positions of ${positions.length} roles and the full catalog. Synthesize an INITIAL unified proposal: the set of techniques to adopt that maximizes cost/speed/convenience while respecting every role's must-haves and avoiding items multiple roles rejected. For each adopted item give a rationale. List anything you dropped (with reason) and open issues that still risk a veto.\n\nPOSITIONS (JSON):\n${JSON.stringify(positions)}\n\nCATALOG (JSON):\n${catalogJson}`,
  { label: 'consensus:moderator-initial', phase: 'Consensus', schema: PROPOSAL_SCHEMA }
)

if (!proposal || !Array.isArray(proposal.proposal)) {
  log('Moderator returned null; building deterministic fallback proposal from adopted-intersection')
  const adoptCount = {}
  for (const pos of positions) for (const id of (pos.adopt || [])) adoptCount[id] = (adoptCount[id] || 0) + 1
  const rejected = new Set()
  for (const pos of positions) for (const r of (pos.reject || [])) rejected.add(r.id)
  const byId = {}
  for (const e of catalog.entries) byId[e.id] = e
  const threshold = Math.ceil(positions.length / 2)
  const chosen = Object.keys(adoptCount).filter(id => adoptCount[id] >= threshold && !rejected.has(id))
  proposal = {
    proposal: chosen.map(id => ({ id, name: (byId[id] && byId[id].name) || id, rationale: `Adopted by ${adoptCount[id]}/${positions.length} roles, rejected by none`, addressesConcerns: '' })),
    droppedWithReason: [],
    openIssues: ['Fallback proposal generated without moderator synthesis (an agent failed); consensus voting still applied below.'],
  }
}

let round = 0
let consensus = false
let finalVotes = []
while (round < 4 && !consensus) {
  round++
  const proposalJson = JSON.stringify(proposal)
  const votes = (await parallel(PERSONAS.map(p => () =>
    agent(
      `You are the ${p.role} (lens: ${p.lens}). Vote on the moderator's current proposal. Set approve=true ONLY if it fully satisfies your must-haves and has no dealbreaker for your role. Otherwise approve=false and list specific vetoes, each with the exact requiredChange that would flip you to approve. Be reasonable — the goal is UNANIMOUS agreement, so only veto genuine dealbreakers, not preferences.\n\nCURRENT PROPOSAL (round ${round}, JSON):\n${proposalJson}`,
      { label: `vote-r${round}:${p.role}`, phase: 'Consensus', schema: VOTE_SCHEMA }
    )
  ))).filter(Boolean)
  if (votes.length === 0) { log(`Consensus round ${round}: all votes failed; aborting loop without consensus`); break }
  finalVotes = votes
  const dissenters = votes.filter(v => !v.approve)
  log(`Consensus round ${round}: ${votes.length - dissenters.length}/${votes.length} approve`)
  if (dissenters.length === 0) { consensus = true; break }
  if (round >= 4) break
  const revised = await agent(
    `You are the MODERATOR. ${dissenters.length} role(s) vetoed the proposal. Revise it to address every veto's requiredChange and every missing must-have WITHOUT introducing new dealbreakers for roles that already approved. Where two vetoes conflict, find a compromise (e.g. make an item optional, phase it, or add a guardrail) and explain it in addressesConcerns. Keep the proposal optimal for cost/speed/convenience.\n\nCURRENT PROPOSAL (JSON):\n${JSON.stringify(proposal)}\n\nALL VOTES THIS ROUND (JSON):\n${JSON.stringify(votes)}`,
    { label: `consensus:moderator-revise-r${round}`, phase: 'Consensus', schema: PROPOSAL_SCHEMA }
  )
  if (revised && Array.isArray(revised.proposal)) proposal = revised
}

// ---------- Phase 5: Playbook ----------
phase('Playbook')

const playbook = await agent(
  `You are the lead moderator writing the FINAL adopted playbook in ${OUT_LANG} (Markdown). Consensus reached: ${consensus}. Rounds used: ${round}.\n\nWrite a practical, prioritized playbook for this team/project: ${TOPIC}. Optimize token/cost, speed, and developer convenience with AI coding agents. Base it strictly on the agreed proposal and catalog. Structure:\n1. Краткое резюме (что внедряем и почему).\n2. Утверждённые практики — сгруппированы по темам (управление контекстом; индексация/поиск вместо загрузки всего в контекст; экономия токенов и кэширование; оркестрация агентов/сабагенты; MCP и инструменты; конвенции репозитория; промт-инжиниринг). Для каждой: что делать, эффект на стоимость/скорость/удобство, усилия на внедрение, источник.\n3. Порядок внедрения (фазы / приоритеты).\n4. Открытые вопросы и компромиссы (если консенсус неполный).\n5. Метрики успеха.\nBe concrete and actionable. Include source URLs where available.\n\nAGREED PROPOSAL (JSON):\n${JSON.stringify(proposal)}\n\nFINAL VOTES (JSON):\n${JSON.stringify(finalVotes)}\n\nCATALOG (JSON):\n${catalogJson}`,
  { label: 'playbook:final', phase: 'Playbook' }
)

return {
  consensusReached: consensus,
  rounds: round,
  catalogSize: catalog.entries.length,
  adoptedCount: (proposal && Array.isArray(proposal.proposal)) ? proposal.proposal.length : 0,
  playbookMarkdown: playbook || '(playbook generation failed)',
  catalog: catalog.entries,
  agreedProposal: proposal,
  finalVotes,
}

# Плейбук: Claude Code / AI-агенты на гигантском проекте (миллионы строк кода)

**Статус:** ПРИНЯТО (консенсус достигнут, единогласно, 2 раунда). Финальный документ ведущего модератора.
**Область:** практики оптимизации токенов/стоимости, скорости и удобства разработчиков для команды, стартующей проект в миллионы строк кода с Claude Code.

---

## 1. Краткое резюме (что внедряем и почему)

Мы принимаем набор из низкозатратных, высокоокупаемых практик, которые сводятся к одному принципу: **точный, минимальный контекст вместо загрузки всего кода в окно модели**. На масштабе в миллионы строк стоимость и качество определяются не размером репозитория, а объёмом _релевантного_ кода, попадающего в контекст, и дисциплиной его удержания в чистоте.

Что внедряем и зачем:

- **Управление контекстом и памятью.** Лёгкий, слоистый `CLAUDE.md` (корень грузится всегда, подкаталоги — по требованию), корневой файл как маршрутизатор задача→документ, ситуативные знания в on-demand Skills. Возвращает 10–20% базового контекста в больших монорепозиториях и снижает число ошибок агента.
- **Поиск/навигация вместо индексации всего.** Grep-first агентный поиск по живой файловой системе + LSP/символьная навигация (единогласный must-have — крупнейший рычаг корректности и скорости). Мы сознательно НЕ строим векторный/embedding-индекс: на нашей кривой стоимости grep+LSP дешевле и точнее.
- **Экономия токенов и кэширование.** Автоматическое prompt-caching (скидка ~90% на чтение), таргетированные диффы (~90% меньше выходных токенов), фильтрация шумного вывода инструментов на источнике, тиринг моделей (Haiku/Sonnet/Opus — экономия ~60–70%).
- **Оркестрация агентов.** Субагенты — строго для read-only исследования и изоляции многословной работы. Параллельные писатели в общие модули ЗАПРЕЩЕНЫ. Мульти-агентная оркестрация (orchestrator-worker ~15x, teams ~7x) ВЫКЛЮЧЕНА по умолчанию, включается только с обоснованием бюджета.
- **MCP и инструменты.** Предпочитаем CLI перед MCP (MCP-схемы стоят ~8–12 КБ контекста в каждом сообщении); единственный MCP, оправдывающий постоянную стоимость, — LSP-мост.
- **Конвенции репозитория.** Enforceable deny-правила на генерируемый/вендорный код, посекционные (per-directory) команды сборки/тестов/линта, малые чистые файлы.
- **Промт-инжиниринг.** Конкретные scoped-промпты с целями верификации, негативные ограничения, Explore→Plan→Code.

**Два блокирующих управленческих контроля** промотированы из открытых вопросов в принятые гейты (разрешили вето Архитектора и DevOps):

1. **Instruction-file-governance** — модель приоритетов/владения/CI-валидации всех конфиг-инъектирующих файлов (`CLAUDE.md`, `.claude/rules`, skills, hooks, output-styles).
2. **MCP/skill supply-chain governance** — ни один MCP-сервер и ни один skill не включается, пока не внесён в version-pinned allowlist, не прошёл PR-ревью на утечки/инъекции и не поставлен под контроль egress.

Всё, что исполняется с привилегиями агента (MCP, skills, hooks), включается ТОЛЬКО после того, как соответствующий гейт действует.

---

## 2. Утверждённые практики (по темам)

Легенда эффекта: **С** = стоимость, **Ск** = скорость, **У** = удобство. Усилия — на внедрение.

### 2.1. Управление контекстом (memory-файлы и окно контекста)

| Практика | Что делать | Эффект | Усилия | Источник |
|---|---|---|---|---|
| **Слоистый / вложенный `CLAUDE.md` по каталогам** (`layered-claude-md`) | Лёгкий корневой файл только с общерепозиторными вещами (команды сборки/тестов, раскладка, конвенции коммитов, критичные гочи); специфику — в per-directory `CLAUDE.md`/`AGENTS.md`, которые грузятся по требованию при чтении файла в каталоге. Запустить `/init` для бутстрапа корня. **ГЕЙТ: под instruction-file-governance.** | С↑↑ Ск↑ У↑↑ — возврат 10–20% базового контекста; один разработчик сократил файл на 1207 строк / ~42k токенов | Низк.–средн. | [memory](https://code.claude.com/docs/en/memory), [large-codebases](https://code.claude.com/docs/en/large-codebases), [42k tokens](https://medium.com/@cem.karaca/my-claude-md-was-eating-42-000-tokens-per-conversation-heres-how-i-fixed-it-85ffba809bd4) |
| **Держать `CLAUDE.md` тощим (<200 строк) и безжалостно чистить** (`prune-claude-md`) | Только факты, которые агент не выведет сам: неочевидные команды, отличия от дефолтов, гочи, квирки среды. Правило на каждую строку: «если убрать — будет ли ошибка?». Ревью правок `CLAUDE.md` в PR; удалять правила, которые чинили старые квирки моделей. | С↑↑ Ск↑ У↑↑ — раздутый файл заставляет агента игнорировать реальные правила | Низк. | [memory](https://code.claude.com/docs/en/memory), [best-practices](https://code.claude.com/docs/en/best-practices) |
| **Корневой memory-файл как маршрутизатор задача→документ** (`root-file-routing-hub`) | Сделать корень не свалкой, а роутером: «чтобы создать email — читай @emails/AGENTS.md». Плюс лёгкая карта кодовой базы (по одной строке на топ-папку). Nearest-wins: ближайший файл переопределяет корень. | С↑↑ Ск↑↑ У↑↑ — сообщается ~35–55% меньше ошибок агента | Низк.–средн. | [AGENTS.md monorepos](https://dev.to/datadog-frontend-dev/steering-ai-agents-in-monorepos-with-agentsmd-13g0), [large codebases](https://claude.com/blog/how-claude-code-works-in-large-codebases-best-practices-and-where-to-start) |
| **Ситуативные знания — в on-demand Skills** (`on-demand-skills`) | Доменные знания и многошаговые воркфлоу (ревью PR, миграции) — в `SKILL.md` под `.claude/skills/`, а не в вечнозагруженном `CLAUDE.md`. Грузятся только имя/описание, тело — при срабатывании. Важное — вверх (тело обрезается после компакции). **ГЕЙТ: под mcp-skill-supply-chain-governance** (ни один skill не включён без allowlist/version-pin/PR-ревью). | С↑↑ Ск↑ У↑↑ | Низк.–средн. | [skills](https://code.claude.com/docs/en/skills), [best-practices](https://code.claude.com/docs/en/best-practices) |
| **Path-scoped правила в `.claude/rules/`** (`path-scoped-rules`) | Разбить инструкции по темам с YAML-frontmatter `paths:` (глобы). Условная загрузка при чтении подходящего файла. Правила без `paths` грузятся всегда, как `CLAUDE.md`. **ГЕЙТ: под instruction-file-governance.** | С↑ Ск→ У↑ | Низк.–средн. | [memory](https://code.claude.com/docs/en/memory), [large-codebases](https://code.claude.com/docs/en/large-codebases) |
| **ADR как долговременная память проекта** (`adr-project-memory`) | Вести ADR (title, context, decision, consequences) с «почему», ссылаться из `CLAUDE.md`, чтобы агент не переоткрывал решённые инварианты. **Политика (non-negotiable): каждый ADR, написанный ИИ, требует человеческого подтверждения в PR** (агент может выдумать «почему»). | С→ Ск↑ У↑ | Средн. | [ADR governance](https://codex.danielvaughan.com/2026/04/28/codex-cli-architecture-decision-records-adr-automated-governance/), [adr.github.io](https://adr.github.io/) |
| **`/clear` между несвязанными задачами** (`clear-between-tasks`) | Полный сброс контекста при переключении на несвязанную работу и после ~двух неудачных циклов исправлений (затем перезапросить свежим). Стейл-контекст пересылается в каждом сообщении. | С↑↑ Ск↑ У↑↑ — сообщается ~2x снижение стоимости и ~60% контекста | Тривиально (нужна привычка) | [best-practices](https://code.claude.com/docs/en/best-practices), [costs](https://code.claude.com/docs/en/costs) |
| **Проактивный `/compact` с фокусом** (`guided-compact`) | Компакция с фокус-строкой на чистых границах фаз (~60% ёмкости, не 95%), а не доверять непрозрачной авто-компакции. После — попросить восстановить цель, изменённые файлы, оставшиеся задачи, команды верификации. | С↑↑ Ск↑ У↑↑ | Тривиально | [context-window](https://code.claude.com/docs/en/context-window), [compact](https://www.mindstudio.ai/blog/claude-code-compact-command-context-management) |
| **Знать, что переживает авто-компакцию, и сохранять это** (`compaction-preservation`) | Системный промпт, output-style и корневой `CLAUDE.md` переинъектируются; вложенные/path-scoped правила — резюмируются (перегружаются при следующем чтении), listing-и skills не перегружаются. Добавить в `CLAUDE.md`: «при компакции всегда сохранять список изменённых файлов и команды тестов»; планы — на диск. Поведение при компакции документируется в precedence-модели governance. | С↑ Ск↑ У↑ | Низк. | [context-window](https://code.claude.com/docs/en/context-window) |
| **Структурированные session-handoff заметки** (`session-handoff-notes`) | Между сессиями писать компактную заметку (текущее состояние, решения и обоснования, следующие шаги, файлы к вниманию) в проект и загружать её в свежую `/clear`'нутую сессию, а не воскрешать раздутую. Формат — компактный структурированный/JSON-подобный (+60–300 токенов, но без ретраев). | С↑↑ Ск↑ У↑ | Средн. | [context management](https://blink.new/blog/claude-code-context-management), [costs](https://code.claude.com/docs/en/costs) |

### 2.2. Индексация/поиск вместо загрузки всего в контекст

| Практика | Что делать | Эффект | Усилия | Источник |
|---|---|---|---|---|
| **LSP / символьная навигация** (`lsp-navigation`) — **единогласный must-have** | Поставить code-intelligence (LSP) плагин + языковые серверы, чтобы агент прыгал к definition/references и получал ошибки типов, вместо grep по частому имени и чтения ложных срабатываний. Слой: grep/rg для широкого дешёвого исследования → LSP для точного символьного подтверждения и безопасных рефакторингов. **Крупнейший рычаг корректности+скорости на миллионах строк; предпосылка безопасного рефакторинга.** | С↑↑ Ск↑↑ У↑ | Средн. (плагин + сервер на каждый язык) | [large codebases](https://claude.com/blog/how-claude-code-works-in-large-codebases-best-practices-and-where-to-start), [LSP](https://www.mindstudio.ai/blog/language-server-protocol-lsp-claude-code-large-codebases) |
| **LSP через MCP (Serena, mcp-language-server)** (`lsp-mcp-bridge`) | Проброс LSP в агента через MCP: `find_symbol`, `find_referencing_symbols`, `get_symbols_overview`, definition/references/hover/diagnostics/rename и символьно-гранулярные правки (`replace_symbol_body`, `insert_after/before_symbol`). Одна атомарная операция вместо 8–12 текстовых шагов. **ГЕЙТ: под mcp-skill-supply-chain-governance** (allowlist, version-pin, PR-ревью, контроль egress ДО включения). Это единственный MCP, проходящий планку «оправдай постоянную стоимость контекста». | С↑↑ Ск↑↑ У↑ | Низк.–средн. | [Serena](https://github.com/oraios/serena), [mcp-language-server](https://github.com/isaacphi/mcp-language-server) |
| **Grep-first агентный поиск** (`grep-first-search`) | Дать агенту ripgrep + glob/read и позволить итеративные циклы поиска по живой ФС без индекса/векторного стора. Ноль стоимости сборки/поддержки; per-query — несколько раундов инструментов (обычно 3–6). **Условие SrDev: grep-first принимается только при установленном LSP рядом — LSP принят, условие выполнено.** Риск staleness-индекса исключён чтением живой ФС. | С↑↑ Ск↑ У↑↑ | Очень низк. (встроено) | [agent search](https://harrisonsec.com/blog/agent-retrieval-cost-curve-claude-code-grep-vs-rag/) |

> **Что НЕ строим и почему.** Векторный/embedding-индекс (`semantic-code-index-mcp`), Merkle-инкрементальный индекс, tree-sitter chunking, contextual embeddings, hybrid-rerank — отклонены всеми: staleness-футган против быстро меняющегося репо, медленнее ripgrep на точных строках, постоянный opex. Grep+LSP детерминированно закрывают точный-символьный поиск. Символьно-графовый индекс (Sourcegraph SCIP) — **отложен** (не забанен): оправдан только на 100M+ строк, требует письменного cost-curve обоснования от Finance и должен быть стандартным (SCIP/LSP, сменяемым, с grep+LSP как fallback). См. §4.

### 2.3. Экономия токенов и кэширование

| Практика | Что делать | Эффект | Усилия | Источник |
|---|---|---|---|---|
| **Prompt caching** (`prompt-caching`) | Кэширование стабильного префикса (tool-defs, system, статический контекст). Reads = 0.1x базового input (−90%), write = 1.25x, окупается со 2-го попадания. Cache-read токены не считаются против rate-limit. **Автоматически в Claude Code.** Finance: ПРОВЕРИТЬ, что активно, и мониторить hit-rate. | С↑↑ Ск↑↑ У↑↑ | Низк./авто | [prompt-caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) |
| **Таргетированные диффы вместо перезаписи файлов** (`targeted-diffs`) | Инструктировать «правь только изменённые строки, не перепечатывай файл». Edit-tool делает exact-string replacement по умолчанию. | С↑↑ Ск↑ У↑↑ — ~90% меньше выходных токенов на правку; 3 строки — с тысяч токенов до ~50 | Низк. | [costs](https://code.claude.com/docs/en/costs) |
| **Фильтрация многословного вывода инструментов на источнике** (`hook-output-filtering`) | PreToolUse-hook: `npm test`/`pytest` через grep на FAIL/ERROR + head; 10 000-строчный лог → только ERROR. Десятки тысяч токенов шума → сотни. **ЗАПРЕТ (вето QA, применён дословно): фильтр, роняющий падающий тест ради токенов, — забаненная конфигурация. Фильтры ОБЯЗАНЫ дословно показывать каждый FAIL/ERROR/ненулевой exit.** Конфиги фильтров — под instruction-file-governance. | С↑↑ Ск↑ У↑ | Средн. | [costs](https://code.claude.com/docs/en/costs), [hooks](https://code.claude.com/docs/en/hooks) |
| **Тиринг/маршрутизация моделей (Haiku/Sonnet/Opus)** (`model-tiering`) | Haiku — триаж/классификация/фронт-инструменты/простые субагенты; Sonnet — рабочая лошадка кодинга; Opus — тяжёлое рассуждение/крупные рефакторинги/архитектура. `/model` + `model:haiku` в конфигах субагентов. **«Никаких дефолт-Opus сессий».** | С↑↑ Ск↑ У↑↑ — ~60–70% экономии против Opus-на-всё | Низк. | [opus vs sonnet vs haiku](https://www.ayautomate.com/blog/opus-vs-sonnet-vs-haiku), [costs](https://code.claude.com/docs/en/costs) |
| **Настройка бюджета extended-thinking** (`thinking-budget-tuning`) | Thinking-токены биллятся как (самый дорогой) output. Понижать effort (`/effort`), отключать thinking в `/config` или капать `MAX_THINKING_TOKENS` (напр. 8000). Держать как разумный дефолт, поднимать осознанно. | С↑↑ Ск↑ У↑ | Низк. | [costs](https://code.claude.com/docs/en/costs), [model-config](https://code.claude.com/docs/en/model-config) |
| **Message Batches API (async −50%)** (`message-batches-api`) — **только не-интерактив** | Для работы без живого ответа (evals, bulk-классификация, offline-обогащение) — JSONL-батч, асинхронно (SLA 24ч, часто 1–2ч). Автоматическая −50% скидка поверх cache. **Не для интерактивного цикла кодинга.** | С↑↑ Ск↓ У↓ (offline) | Средн. | [pricing](https://platform.claude.com/docs/en/build-with-claude/pricing) |
| **Server-side очистка результатов инструментов (context editing)** (`context-editing-tool-clearing`) | Удаляет стейл tool-outputs (занимают 70–80% бюджета), сохраняя cache-префикс лучше клиентской обрезки. **Автоматически в Claude Code. Условие QA: НИКОГДА не чистить список изменённых файлов / состояние тестов; парить с plan/handoff-персистентностью.** | С↑↑ Ск↑ У↑ — цитируется ~29–39% улучшение | Средн./авто | [context-editing](https://platform.claude.com/docs/en/build-with-claude/context-editing) |

### 2.4. Оркестрация агентов / субагенты

| Практика | Что делать | Эффект | Усилия | Источник |
|---|---|---|---|---|
| **Делегировать исследование и многословную работу субагентам** (`subagent-context-isolation`) | Read-only Haiku Explore-агент в своём изолированном ~200k окне возвращает короткое резюме — многословные чтения не попадают в главное окно. **ОГРАНИЧЕНО: только read-only/исследование, НЕ авторство кода в общих модулях (вето SrDev/QA на параллельных писателей).** Read-only research-субагенты НЕ получают write/exec инструментов. Суммарный расход может расти → гейт за живым spend-instrumentation. | С↑↑ Ск↑↑ У↑↑ (в границах) | Низк.–средн. | [sub-agents](https://code.claude.com/docs/en/sub-agents), [context-window](https://code.claude.com/docs/en/context-window) |
| **Tool-restricted, model-tiered субагенты** (`tool-restricted-tiered-subagents`) | `tools`-allowlist / `disallowedTools`-denylist + `model:haiku` = least-privilege и лимит на роль. Research-агент = Read/Grep/Glob, без записи. Self-contained бриф (цель, формат вывода, границы). **Read-only research-роли НЕ получают write/exec — связанное требование под mcp-skill-supply-chain-governance.** | С↑↑ Ск↑ У↑ | Низк. | [sub-agents](https://code.claude.com/docs/en/sub-agents), [multi-agent](https://www.anthropic.com/engineering/multi-agent-research-system) |
| **Изоляция git worktree для параллельных агентов** (`git-worktree-isolation`) | Каждому параллельному агенту — свой worktree (отдельная рабочая директория на своей ветке). Флаг `-w/--worktree` или `isolation: worktree` во frontmatter. Ветвиться от стабильной базы (main). **Практический потолок ~2–4 параллельных.** Единственное санкционированное параллельное использование — read-only исследование в изоляции, НЕ параллельные писатели. | С→ Ск↑↑ У↑ | Низк. | [worktrees](https://code.claude.com/docs/en/worktrees) |

> **Жёсткая граница мульти-агентности (все роли).** `orchestrator-worker` (~15x токенов), `parallel-fan-out`, `small-coordinated-teams` (~7x) — **ВЫКЛЮЧЕНЫ по умолчанию**, включаются только с per-use обоснованием бюджета (Finance/DevOps сохраняют вето на включение любого по дефолту). QA дополнительно **банит любых конкурентных писателей в общие модули**. Тонкая грань между дешёвым read-only Haiku-исследователем (принято) и 10+ воркерами / 15x расходом легко пересекается — нужна жёсткая политика + потолок ~2–4.

### 2.5. MCP и инструменты

| Практика | Что делать | Эффект | Усилия | Источник |
|---|---|---|---|---|
| **Предпочитать CLI перед MCP; чистить неиспользуемые MCP-серверы** (`prefer-cli-over-mcp`) | MCP tool-defs = ~8–12 КБ контекста, пересылаются в каждом сообщении. Предпочитать встроенные CLI (gh, aws, gcloud), отключать неиспользуемые серверы `/mcp`, `/context` для аудита. **MCP-серверы — только по явному allowlist (mcp-skill-supply-chain-governance), с первого дня.** | С↑↑ Ск↑ У↑ — сообщается 43–62% сокращение воркфлоу | Низк.–средн. | [costs](https://code.claude.com/docs/en/costs), [github token efficiency](https://github.blog/ai-and-ml/github-copilot/improving-token-efficiency-in-github-agentic-workflows/) |
| **Tool Search Tool (on-demand обнаружение инструментов)** (`tool-search-tool`) | Вместо предзагрузки всех схем — `defer_loading` + Tool Search; агент ищет по ключевым словам, грузятся 3–5 релевантных (~3K токенов). **В Claude Code активируется автоматически**, когда tool-описания превышают ~10% окна. Делает отклонённую dynamic-toolset/schema-compression инфраструктуру ненужной; выигрывает токены БЕЗ деградации корректности аргументов (предпочтение QA). | С↑↑ Ск↑ У↑↑ — префикс −85%+ | Очень низк./авто | [tool-search-tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool), [advanced tool use](https://www.anthropic.com/engineering/advanced-tool-use) |

### 2.6. Конвенции репозитория

| Практика | Что делать | Эффект | Усилия | Источник |
|---|---|---|---|---|
| **Блокировать чтение генерируемого/вендорного кода через `permissions.deny`** (`permissions-deny-generated`) | В `.claude/settings.json` `permissions.deny` добавить Read-правила: `Read(./**/dist/**)`, `Read(./**/*.generated.*)`, `Read(./vendor/**)`. Предпочтительнее `.claudeignore` (тот только скрывает автообнаружение и обходится явным чтением); deny реально блокирует встроенные file-tools и распознанные bash file-команды. Покрывает секреты/креды/защищённые пути. | С↑ Ск→ У↑ | Низк. | [large codebases](https://code.claude.com/docs/en/large-codebases), [blog](https://claude.com/blog/how-claude-code-works-in-large-codebases-best-practices-and-where-to-start) |
| **`claudeMdExcludes` и scoping подкаталогов для монорепо** (`claude-md-excludes`) | В `.claude/settings.local.json` задать `claudeMdExcludes`-глобы (`**/packages/legacy-*/**`), чтобы не подтягивать инструкции чужих/legacy-пакетов. Ещё лучше — запускать Claude из подкаталога задачи. `worktree.sparsePaths` — чекаутить только нужное. Под instruction-file-governance. | С↑ Ск↑ У↑ | Низк. | [large codebases](https://code.claude.com/docs/en/large-codebases), [memory](https://code.claude.com/docs/en/memory) |
| **Посекционные команды сборки/тестов/линта** (`per-directory-build-commands`) | Документировать применимые test/build/lint команды в `CLAUDE.md`/`AGENTS.md` каждого модуля, чтобы агент гонял scoped-команды (тесты одного пакета), а не полный монорепо-suite, заливающий контекст и вызывающий таймауты. Парить с hook-фильтрацией вывода. | С↑ Ск↑ У↑ | Средн. | [large codebases](https://claude.com/blog/how-claude-code-works-in-large-codebases-best-practices-and-where-to-start) |
| **Малые чистые файлы** (`small-clean-files`) | Малые, связные файлы по границам функций/классов. Стоимость токенов растёт с объёмом _релевантного_ кода, не всего репо. Стоячая норма гигиены, не разовая задача. | С↑ Ск↑ — исследования: ~7–8% меньше токенов, ~34% меньше повторных заходов в файл | Высок. (постоянно) | [arxiv](https://arxiv.org/html/2605.20049v1) |
| **Детерминированные гарантии через hooks; устойчивое поведение через output-styles** (`hooks-deterministic`) | Для действий, которые ДОЛЖНЫ происходить каждый раз (lint-on-edit, блок записи в защищённую папку, тесты как Stop-hook гейт) — hooks (исполняются как код, детерминированы, в отличие от совещательного `CLAUDE.md`). Output-styles инъектируются в system-prompt (высший вес, кэшируются) для поведения, переживающего компакцию. **ГЕЙТ: под instruction-file-governance** (precedence + CI-валидация). QA-условие: фильтры могут резюмировать, но обязаны показывать каждый FAIL/ERROR дословно. | С↑ Ск↑ У↑ — единственный enforceable слой консистентности | Средн. (hooks) / низк. (styles) | [hooks](https://code.claude.com/docs/en/hooks), [steering](https://claude.com/blog/steering-claude-code-skills-hooks-rules-subagents-and-more) |

### 2.7. Промт-инжиниринг и планирование

| Практика | Что делать | Эффект | Усилия | Источник |
|---|---|---|---|---|
| **Конкретные scoped-промпты с целями верификации** (`specific-scoped-prompts`) | Вместо «улучши кодовую базу» — точная цель с файлом/функцией/изменением («добавь валидацию входа в функцию login в auth.ts»). Дать цели верификации (тест-кейсы, ожидаемый вывод), чтобы агент самопроверялся. Тестировать инкрементально. Экономия зависит от привычки → шаблоны/онбординг. | С↑↑ Ск↑ У↑↑ | Низк. | [costs](https://code.claude.com/docs/en/costs), [best-practices](https://www.anthropic.com/engineering/claude-code-best-practices) |
| **Негативные ограничения (scope fencing)** (`negative-constraint-fencing`) | Явные исключения: «не переделывай архитектуру», «не добавляй зависимости», «не трогай несвязанные файлы». Кап на размер генерации и collateral-правки. QA: это _совещательно_ — реальная гарантия остаётся за `permissions.deny` + protected-path hooks + ревью полного диффа. | С↑ Ск↑ У↑ | Низк. | [arxiv](https://arxiv.org/pdf/2604.27296), [costs](https://code.claude.com/docs/en/costs) |
| **Explore → Plan → Code (Plan Mode), план на диск** (`explore-plan-code-commit`) | Plan Mode (Shift+Tab): агент читает файлы и предлагает подход на одобрение без правок; редактировать план (Ctrl+G), затем реализовать. **Пропускать для однострочных диффов** (снимает опасения EM/PO о ceremony-creep). Для длинных кросс-пакетных задач — план в markdown-файл, чтобы пережил компакцию. | С↑ Ск↑↑ У↑↑ — 2–4x быстрее сходимость | Низк. | [best-practices](https://code.claude.com/docs/en/best-practices), [large-codebases](https://code.claude.com/docs/en/large-codebases) |
| **Внешняя персистентность плана/памяти** (`external-plan-persistence`) | Писать план и долговременное состояние в файл в начале, перезагружать. Переживает >200k усечение и лоссовую компакцию. Общий tasks.md позволяет воркерам заявлять/закрывать задачи. **QA хочет enforced, не опционально, для многодневной работы.** | С→ Ск↑ У↑ | Низк.–средн. | [multi-agent](https://www.anthropic.com/engineering/multi-agent-research-system) |

### 2.8. Управленческие гейты (блокирующие, near-zero runtime-стоимость)

| Практика | Что делать | Эффект | Усилия | Источник |
|---|---|---|---|---|
| **Модель governance инструкционных файлов** (`instruction-file-governance`) — **блокирующий deliverable** | Поставляет: (1) документированную nearest-wins модель приоритетов для `CLAUDE.md` / `.claude/rules` / skills / hooks / output-styles, включая что переживает компакцию; (2) названного владельца `.claude`-конфига как платформенного артефакта; (3) обязательное PR-ревью каждой правки инструкционного файла + CI-валидацию конфига на каждом изменении; (4) стоячий процесс чистки мёртвых правил. **Сознательно тощий scope** (один precedence-док, один владелец, уже действующая PR-дисциплина, один CI-lint шаг) — чтобы НЕ вернуть ceremony/velocity-drag. Все конфиг-инъектирующие техники (layered-md, path-scoped-rules, on-demand-skills, hooks, output-styles) ГЕЙТИРОВАНЫ на неё. | С→ Ск→ У↑ (near-zero $) | Низк. (процесс) | [memory](https://code.claude.com/docs/en/memory), [hooks](https://code.claude.com/docs/en/hooks) |
| **MCP/skill supply-chain и prompt-injection контроли** (`mcp-skill-supply-chain-governance`) — **связывающая предпосылка** | Каждый MCP-сервер и сторонний skill исполняется с привилегиями агента (RCE-эквивалент). До включения любого: в version-pinned явном allowlist; PR-ревью на утёкшие секреты + injected-instruction риск; контроль egress. Read-only research-субагенты НЕ получают write/exec. **Ни один MCP/skill не включён, пока контроль не действует.** Совместимо с prefer-cli-over-mcp: allowlist — это конкретное принуждение той дисциплины. Гейтирует lsp-mcp-bridge и on-demand-skills. | С→ Ск→ У→ (безопасность) | Низк. (allowlist + ревью) | (внутренняя политика) |
| **Инструментирование расхода ДО раскатки** (`spend-instrumentation`) — **жёсткий гейт** | Пилот на малой группе, `/usage` (атрибуция стоимости на skills/субагентов/MCP), workspace spend-limits + per-user TPM/RPM caps по размеру команды. **Обязательно: закапать rate-limit авто-созданного Claude Code workspace, чтобы он НЕ мог заголодать production-API нагрузки.** Должно приземлиться ДО масштабирования субагентов/worktree. Enterprise-усреднение ~$13/dev/активный день, ~$150–250/dev/мес, но разброс до 100x. | С↑ (предотвращает blowout) У↑ | Низк.–средн. (админ) | [costs](https://code.claude.com/docs/en/costs), [every feature](https://blog.sshh.io/p/how-i-use-every-claude-code-feature) |

---

## 3. Порядок внедрения (фазы / приоритеты)

### Фаза 0 — Гейты и безопасность (ДО всего остального, блокирующая)
1. **spend-instrumentation** — spend-limits + per-user rate caps + rate-cap workspace против голодания production-API. Пилотная группа. *Ничто ниже не масштабируется, пока это не приземлилось.*
2. **instruction-file-governance** — precedence-док, назначенный владелец `.claude`, PR-ревью + CI-lint инструкционных файлов, процесс чистки. *Гейт для всего конфиг-инъектирующего.*
3. **mcp-skill-supply-chain-governance** — version-pinned allowlist, PR-ревью на секреты/инъекции, контроль egress, read-only research-роли без write/exec. *Гейт для любого MCP/skill.*

### Фаза 1 — Фундамент контекста и поиска (день 1, низкие усилия, высокая отдача)
4. **prune-claude-md** + **layered-claude-md** + **root-file-routing-hub** (`/init`, разбить, почистить <200 строк корень).
5. **permissions-deny-generated** + **claude-md-excludes** (deny на dist/vendor/generated, exclude legacy-пакетов).
6. **prefer-cli-over-mcp** (с первого дня; MCP только по allowlist) + **tool-search-tool** (авто).
7. **grep-first-search** (встроено) + **prompt-caching** (авто; Finance проверяет активность и hit-rate).
8. **model-tiering** («никаких дефолт-Opus») + **thinking-budget-tuning** (капнуть дефолт).

### Фаза 2 — Структурная навигация (ключевой рычаг; требует провижининга)
9. **lsp-navigation** — плагин + языковой сервер на каждый язык репо (явно забюджетировано, см. §4).
10. **lsp-mcp-bridge** — Serena / mcp-language-server, ПОСЛЕ прохождения gate Фазы 0.3 (allowlist/version-pin/PR-ревью/egress).

### Фаза 3 — Дисциплина воркфлоу и вывода (привычки + шаблоны)
11. **targeted-diffs**, **specific-scoped-prompts**, **negative-constraint-fencing** — через одностраничный team-default плейбук + онбординг.
12. **explore-plan-code-commit** + **external-plan-persistence** (план на диск; пропускать однострочники).
13. **clear-between-tasks** + **guided-compact** + **compaction-preservation** + **session-handoff-notes**.
14. **per-directory-build-commands** + **hooks-deterministic** + **hook-output-filtering** (с ЗАПРЕТОМ ронять FAIL/ERROR).
15. **adr-project-memory** (с человеческим PR-подтверждением ИИ-черновиков).

### Фаза 4 — Изоляция и оркестрация (после того, как spend-instrumentation работает)
16. **git-worktree-isolation** (потолок ~2–4).
17. **subagent-context-isolation** + **tool-restricted-tiered-subagents** — строго read-only, без параллельных писателей.
18. **context-editing-tool-clearing** (авто; QA-условие — не чистить modified-files/test-state).
19. **message-batches-api** — по мере появления offline-задач (evals, bulk).

### Стоячие нормы (непрерывно)
- **small-clean-files** — постоянная гигиена.
- Чистка мёртвых правил под instruction-file-governance.
- Пилотная валидация ROI против собственного `/usage` (см. §4).

---

## 4. Открытые вопросы и компромиссы

Консенсус на принятом наборе — полный (единогласное одобрение). Ниже — сознательно отложенные/непроверенные вопросы, оставленные открытыми, а не забаненные.

1. **Символьно-графовый индекс / Sourcegraph SCIP.** Принят Архитектором+PO, отклонён как техника дня-1 остальными пятью. Net-dropped как дефолт, но **отложен, не забанен**. Открытое решение: прошёл ли наш репо точку перегиба cost-curve. Если покупается — обязан быть стандартным (SCIP/LSP, сменяемым, без проприетарного embedding-формата), с grep+LSP как рабочим fallback. **Finance требует письменного cost-curve бизнес-кейса до финансирования.** Риск: Архитектор/PO могут ветировать предложение, полностью закрывающее этот путь.
2. **Семантический/embedding retrieval — реоткрыватель (SrDev).** Grep-first принятие SrDev условно на LSP, отгружаемом рядом. LSP принят → условие держится. Но если консенсус позже уронит или недо-обеспечит LSP, SrDev хочет реоткрыть вопрос семантического индекса, а не отгружать на голом grep. **Держать LSP профинансированным per-language, иначе условие ломается.**
3. **Sizing spec-driven-development.** Принят Архитектором/EM/PO/QA, но НЕ в ядре. EM и PO мандатируют только ВЫШЕ порога размера — иначе бюрократический drag; PO предупреждает о ceremony-creep. Нужен явный size-gate: когда применять полную Spec-Kit церемонию против простого Explore→Plan. Оставлен вне ядра до этого порога.
4. **ast-grep структурный поиск.** Принят SrDev/Архитектором/QA, отклонён PO как специалист-налог на большую команду. **Остаётся опциональным power-user инструментом, не командным стандартом** — удовлетворяет адоптеров без навязывания learning-cost.
5. **Жёсткая граница мульти-агентности.** orchestrator-worker / parallel-fan-out / small-teams — OFF по умолчанию, per-use обоснование бюджета (Finance/DevOps сохраняют вето на дефолт-включение). Нужна жёсткая политика + потолок ~2–4, не только гайд. QA дополнительно банит конкурентных писателей в общие модули.
6. **Habit-dependent экономия не валидирована (EM, Finance).** clear/compact/scoped-prompts/targeted-diffs/handoff-notes дают ценность только при постоянном применении; многие цитируемые цифры — анекдоты одиночных блогов. **Трактовать цитируемый ROI как гипотезы для валидации против собственного `/usage` в пилоте.** Подпирать привычки одностраничным плейбуком + онбордингом + hooks где enforceable, а не сваливать 45 техник на новичков.
7. **Мониторинг hit-rate prompt-кэша (Finance, QA).** Кэширование принято и автоматично, но длинные циклы агента могут молча свалиться в cache MISS (проблема 20-блочного lookback), перебилля весь префикс до 1.25x вместо 0.1x — невидимый 10x+ swing. Ручной второй cache-breakpoint НЕ принят (ниже уровня команды). Если запускаем кастомное SDK-приложение — один платформенный владелец обязан владеть мониторингом cache-hit-rate.
8. **Гейт ревью ИИ-контента (принятая non-negotiable политика).** Каждый ИИ-черновик ADR и каждый ИИ-авторский `CLAUDE.md`/rule/skill/hook может закодировать выдуманные конвенции, уводящие все будущие сессии. **Человеческое PR-подтверждение ADR и каждой правки инструкционного файла — enforced политика** (сложена в instruction-file-governance + adr-project-memory). Остаётся в списке для пилотного подтверждения, что гейт реально работает.
9. **Стоимость провижининга LSP (DevOps).** Языковой сервер на каждый язык через миллионы строк — реальная работа по установке + версионной поддержке на dev-машинах и CI-образах. **Принято и явно забюджетировано**, не предполагается бесплатным. Недо-обеспеченный LSP триггерит grep-only вето SrDev (п.2). DevOps подтвердил: это статья бюджета, не security-gate.
10. **Пилотная валидация двух промотированных governance-deliverable.** instruction-file-governance и mcp-skill-supply-chain-governance приняты как гейты, но их реальный overhead (латентность CI-валидации, turnaround ревью, бремя поддержки allowlist) **обязан измеряться в пилоте**. Если overhead материален — **тюнить scope** (CI-lint только на изменённых файлах, батч-ревью skill/MCP), а не ронять гейт.

---

## 5. Метрики успеха

**Стоимость**
- Стоимость на dev / активный день и / месяц против бенчмарка (~$13/день, ~$150–250/мес); отслеживать P90 и выбросы (цель — сжать разброс, который доходит до 100x).
- **Prompt-cache hit-rate** (цель: высокий и стабильный; алерт на просадки в длинных циклах — п.4.7).
- Доля сессий по тиру моделей: подтвердить **нулевые дефолт-Opus сессии**; Haiku на триаже/субагентах, Sonnet — рабочая лошадка.
- Средние выходные токены на правку (валидировать ~90% снижение от targeted-diffs).
- Токены, сэкономленные hook-фильтрацией вывода (шум тестов/логов: десятки тысяч → сотни).
- Стоимость batch-обработки против синхронной на offline-задачах (валидировать −50%).

**Скорость**
- Время сходимости на задачу (валидировать заявленные 2–4x от Explore→Plan).
- Число текстовых поисковых шагов на навигационную задачу до/после LSP (цель: 8–12 → ~1 атомарный вызов).
- Соотношение ложных grep-чтений до/после LSP.
- Базовый контекст, потребляемый до начала работы (цель: возврат 10–20% от layered/pruned `CLAUDE.md`; `/context` для аудита).

**Качество / корректность (линза QA)**
- Частота багов, сгенерированных агентом (цель: ~35–55% снижение от routing-hub; отслеживать тренд).
- Регрессии от collateral-правок (должны падать благодаря permissions.deny + scope-fencing + ревью полного диффа).
- **Аудит запретов:** подтвердить в пилоте, что забаненная конфигурация фильтра (роняющая FAIL/ERROR) НЕ существует и что каждый FAIL/ERROR/ненулевой exit виден дословно.
- **Гейт ИИ-контента:** 100% ИИ-черновиков ADR / правок инструкционных файлов имеют человеческое PR-подтверждение.
- Инциденты потери данных при компакции (цель: ноль load-bearing потерь; modified-files/test-state/планы всегда переживают).

**Governance / безопасность**
- 100% включённых MCP-серверов и skills — в version-pinned allowlist, PR-ревью, egress-контроле до включения.
- Zero-инцидентов голодания production-API рабочими нагрузками Claude Code workspace.
- **Overhead governance-гейтов** (латентность CI, turnaround ревью, поддержка allowlist) — измерять; если материален, тюнить scope, а не ронять гейт (п.4.10).
- Задержка/полнота CI-валидации инструкционных файлов; каденс чистки мёртвых правил.

**Валидация привычек (пилот)**
- Комплаенс `/clear` между несвязанными задачами и `/compact` на границах фаз.
- Все habit-зависимые экономии (clear/compact/scoped-prompts/targeted-diffs/handoff-notes) — валидировать как гипотезы против собственного `/usage`, не банковать заранее.
- Онбординг-нагрузка: подтвердить, что команда работает с одностраничного team-default плейбука, а не 45 техник, сваленных на новичков.

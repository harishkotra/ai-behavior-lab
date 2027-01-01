# AI Behavior Lab

A developer-first playground to debug how LLM output changes when you enable or disable:

- Memory
- Context retrieval
- Harness/tools

The app compares behavior side-by-side so teams can answer a practical production question:

> Why did this prompt work in demo mode but fail in production?

## Features

- 4-way split comparison:
  - Base (no memory, no context, no tools)
  - Memory ON
  - Context ON
  - Harness ON
- Toggle playground for single-path testing
- “What Changed” panel per run
- Final prompt introspection per run
- Latency, token, estimated cost telemetry
- Tool-call timeline
- Provider health checks with preflight warnings
- Shareable URL state

## Tech Stack

### Frontend

- Next.js 15 (App Router)
- React 19
- Tailwind CSS
- Zustand (state)
- Recharts (telemetry charts)
- Lucide React (icons)

### Backend / Runtime

- Next.js route handlers
- Flue SDK (`@flue/sdk`) agent file
- LangChain:
  - `BufferMemory` for conversational memory
  - `MemoryVectorStore` + retriever for context injection
- Tavily Search tool (`@langchain/community/tools/tavily_search`)

## Architecture

```mermaid
flowchart LR
  UI["Next.js UI\nPrompt Console + Comparison Grid"] --> API["POST /api/behavior"]
  API --> ORCH["runBehaviorScenario()"]
  ORCH --> MEM["LangChain BufferMemory\nload/save by sessionId"]
  ORCH --> RET["Retriever\nMemoryVectorStore + embeddings"]
  ORCH --> TOOL["Tavily Tool\nif harness ON"]
  ORCH --> LLM["Provider Model\nOpenAI / Featherless / Ollama"]
  LLM --> RESP["output + metadata\nlatency/tokens/cost/timeline"]
  RESP --> UI

  UI --> HEALTH["GET /api/health"]
  HEALTH --> UI
```

### Request lifecycle

1. User enters one prompt.
2. UI calls `/api/behavior` in either:
   - `compare` mode (4 parallel scenarios), or
   - `single` mode (toggle playground)
3. Runtime composes final prompt from:
   - system instructions,
   - optional memory,
   - optional context,
   - optional tool outputs
4. Model executes (optionally with tool binding).
5. API returns text + diagnostics.

## Project Structure

```txt
app/
  api/
    behavior/route.ts
    health/route.ts
  globals.css
  layout.tsx
  page.tsx

components/
  behavior-card.tsx
  health-check.tsx
  observability-panels.tsx
  toggle-playground.tsx

lib/
  context.ts
  health.ts
  llm.ts
  memory.ts
  pricing.ts
  providers.ts
  store.ts
  types.ts

.flue/agents/
  behavior.ts
```

## Environment Setup

Copy env template:

```bash
cp .env.example .env
```

Set the keys you need:

```env
OPENAI_API_KEY=
FEATHERLESS_API_KEY=
TAVILY_API_KEY=
```

Ollama defaults to local OpenAI-compatible endpoint:

```env
OLLAMA_BASE_URL=http://localhost:11434/v1
OLLAMA_MODEL=llama3.1:8b
```

## Local Development

Install + run:

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run start
```

## Key Implementation Snippets

### Behavior API fan-out (compare mode)

```ts
const scenarios = [
  { key: "base", flags: { memoryOn: false, contextOn: false, harnessOn: false } },
  { key: "memory", flags: { memoryOn: true, contextOn: false, harnessOn: false } },
  { key: "context", flags: { memoryOn: false, contextOn: true, harnessOn: false } },
  { key: "harness", flags: { memoryOn: false, contextOn: false, harnessOn: true } }
];

const runs = await Promise.all(
  scenarios.map((s) => runBehaviorScenario({ ...payload, ...s.flags }, s.key))
);
```

### Memory retrieval + persistence

```ts
const memory = getSessionMemory(sessionId);
const loaded = await memory.loadMemoryVariables({ input });
await memory.saveContext({ input }, { output });
```

### Context retrieval

```ts
const store = await MemoryVectorStore.fromDocuments(docs, new FakeEmbeddings());
const retriever = store.asRetriever(2);
const context = await retriever.invoke(input);
```

### Tool execution in harness mode

```ts
const tavily = new TavilySearchResults({ maxResults: 3, apiKey: process.env.TAVILY_API_KEY });
const withTools = model.bindTools([tavily]);
const first = await withTools.invoke(messages);
```

## Forking and Contributing

1. Fork repository
2. Clone your fork
3. Create branch:

```bash
git checkout -b feature/your-feature
```

4. Run dev server and test manually
5. Commit with focused messages
6. Open PR with:
   - change summary,
   - screenshots/videos,
   - test notes,
   - risk notes

### Suggested PR checklist

- No hardcoded secrets
- All new UI supports mobile
- Build passes (`npm run build`)
- Health checks updated if env requirements changed
- New behavior paths reflected in diagnostics panels

## Ideas for New Features

- Session replay timeline with diff between runs
- Prompt versioning and snapshot compare
- Regression suite runner (batch prompts + pass/fail thresholds)
- Token/cost budgets with alerts
- “Bad memory injection” chaos mode presets
- Export comparison as Markdown/JSON report
- Provider latency benchmark mode across N runs
- Team annotations on runs and prompt artifacts

## Security Notes

- Keep `.env` out of VCS
- Scope API keys by environment
- Treat tool outputs as untrusted data

## License

MITNC-1.1: MIT-style terms plus a No Capture clause.

Use, copy, modify, merge, publish, distribute and sell this freely, commercial use included.

It is not OSI open source. A lab that trains on public knowledge and then restricts public
research, or VIP-gates frontier models to a hand-picked few, is excluded from the license
until that conduct has been cured publicly for 30 consecutive days.

See [LICENSE](LICENSE) for the full text.

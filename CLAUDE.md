# CLAUDE.md - Agent Flow IDE

## Project Overview

**Agent Flow IDE** is an Electron desktop app that provides a visual canvas where users type a prompt at the center and a network of specialized AI sub-agents fans out radially. Each agent is a node on a draggable, zoomable React Flow canvas. The app calls **Claude Code CLI locally** via `child_process.spawn` — no API key needed, runs over the user's existing Claude subscription.

**Repo**: `lucakammerer/coding-gui`

## Tech Stack

- **Electron 35** via `electron-vite` v3 — Desktop app with Main + Preload + Renderer processes
- **React 19** + TypeScript + **Tailwind CSS v4** — Frontend in Renderer
- **React Flow (`@xyflow/react` v12)** — Node-based canvas with drag, zoom, MiniMap
- **Zustand v5** — State management for the agent network
- **Claude Code CLI** — Locally invoked via `child_process.spawn` (NOT an API SDK)
- **SQLite (`better-sqlite3`)** — Persistent context storage
- **IPC** (Electron `contextBridge`) — Main↔Renderer communication
- **pnpm** as package manager

## Architecture

```
┌─────────────────────────────────────────────────────┐
│  Renderer (React + React Flow + Zustand + Tailwind) │
│                                                     │
│   PromptNode (center) ──→ AgentNodes (radial)       │
│   Zustand Store ← IPC Events from Main              │
└──────────────────────┬──────────────────────────────┘
                       │ IPC (contextBridge / preload)
┌──────────────────────┴──────────────────────────────┐
│  Main Process (Node.js in Electron)                  │
│                                                      │
│   Orchestrator ──→ ClaudeRunner ──→ spawn('claude')  │
│   SQLite DB ──→ Sessions, Agents, Context, Edges     │
│   Max 5 parallel agent processes                     │
└──────────────────────────────────────────────────────┘
```

**Flow**: User Prompt → Orchestrator spawns Planner agent (claude CLI) → Planner returns JSON plan → Orchestrator parses plan → Spawns child agents (coder/researcher/reviewer) at radial positions → Output streams via IPC → Canvas shows expanding network.

## Project Structure

```
coding-gui/
├── electron/
│   ├── main.ts                          # Electron entry: window, IPC handlers, PATH fix
│   ├── preload.ts                       # contextBridge: exposes agentAPI to renderer
│   └── lib/
│       ├── agents/
│       │   ├── types.ts                 # Shared types (AgentType, AgentStatus, IPC events)
│       │   ├── orchestrator.ts          # Agent spawning, coordination, planner parsing
│       │   ├── claude-runner.ts         # Claude CLI process management (spawn/kill)
│       │   ├── state-machine.ts         # Agent lifecycle states and transitions
│       │   ├── prompts.ts              # System prompts per agent type + planner prompt builder
│       │   └── context-manager.ts      # Shared context read/write to SQLite
│       ├── db/
│       │   ├── schema.ts               # SQLite schema (sessions, agents, context_entries, edges)
│       │   └── client.ts               # SQLite singleton (WAL mode, foreign keys ON)
│       └── layout/
│           └── radial.ts               # Radial position calculation for child agents
├── src/
│   ├── main.tsx                         # React entry point
│   ├── App.tsx                          # Root: ReactFlowProvider + Canvas + Panels + StatusBar
│   ├── components/
│   │   ├── canvas/
│   │   │   ├── AgentCanvas.tsx          # React Flow canvas with nodeTypes/edgeTypes
│   │   │   ├── nodes/
│   │   │   │   ├── PromptNode.tsx       # Central prompt input (textarea + folder select)
│   │   │   │   └── AgentNode.tsx        # Agent card (type badge, status, output preview)
│   │   │   └── edges/
│   │   │       └── AnimatedEdge.tsx     # Status-colored edges with glow effect
│   │   ├── panels/
│   │   │   ├── AgentDetailPanel.tsx     # Sidebar: full agent output + cancel button
│   │   │   └── ContextPanel.tsx        # Shared context viewer (top-right overlay)
│   │   └── status/
│   │       └── StatusBar.tsx           # Bottom bar: Claude CLI status, agent counts
│   ├── lib/
│   │   ├── store/
│   │   │   └── agent-store.ts          # Zustand store: nodes, edges, IPC event handlers
│   │   ├── ipc/
│   │   │   └── hooks.ts               # useAgentStream (IPC→Store), useClaudeCheck
│   │   └── types.ts                   # Renderer types + Window.agentAPI declaration
│   └── styles/
│       └── globals.css                 # Tailwind import, dark theme, React Flow overrides
├── package.json
├── electron.vite.config.ts             # electron-vite config (main/preload/renderer)
├── tsconfig.json                       # References tsconfig.node.json + tsconfig.web.json
├── tsconfig.node.json                  # Electron (main/preload) TS config
└── tsconfig.web.json                   # Renderer TS config (JSX, path aliases)
```

## Commands

```bash
pnpm install          # Install dependencies
pnpm dev              # Start in dev mode (HMR, DevTools auto-open)
pnpm build            # Production build → out/main/ + out/preload/ + out/renderer/
pnpm preview          # Preview production build
```

## Key Architecture Decisions

| Decision | Reason |
|---|---|
| `electron-vite` v3 | Modern Electron build with Vite, HMR support, separate main/preload/renderer |
| Claude CLI via `spawn` | No API key management, uses existing Claude subscription |
| `stdin.end('')` | Non-interactive mode — close stdin immediately after spawn |
| `--no-session-persistence` | Each agent is a one-shot CLI invocation |
| `resolveClaudePath()` | Electron GUI apps on macOS don't inherit shell PATH |
| `fixPath()` in main.ts | Adds `~/.local/bin`, `/usr/local/bin`, `/opt/homebrew/bin` to `process.env.PATH` |
| nanoid externalized | nanoid v5 is ESM-only; works via `require()` in Electron's Node 22+ |
| Inline styles in nodes | React Flow nodes render outside normal CSS cascade; Tailwind classes work for layout but colors use inline hex values |
| Duplicate types | `electron/lib/agents/types.ts` and `src/lib/types.ts` define same IPC event shapes separately to avoid cross-boundary imports |

## IPC Channels

### Renderer → Main (invoke/handle)

| Channel | Preload Method | Purpose |
|---|---|---|
| `claude:check` | `checkClaude()` | Check if Claude CLI is installed |
| `agent:submit` | `submitPrompt(prompt, projectDir?)` | Submit prompt, spawn planner |
| `agent:cancel` | `cancelAgent(agentId)` | Cancel a running agent |
| `context:get` | `getContext(sessionId)` | Fetch shared context entries |
| `dialog:selectFolder` | `selectFolder()` | Native folder picker dialog |

### Main → Renderer (send/on)

| Channel | Preload Listener | Data |
|---|---|---|
| `agent:spawned` | `onAgentSpawned(cb)` | id, sessionId, type, title, parentId, positionX/Y |
| `agent:status` | `onAgentStatus(cb)` | agentId, status |
| `agent:output` | `onAgentOutput(cb)` | agentId, delta, accumulated |
| `agent:complete` | `onAgentComplete(cb)` | agentId, output |
| `agent:error` | `onAgentError(cb)` | agentId, error |
| `edge:created` | `onEdgeCreated(cb)` | edgeId, sourceId, targetId, label |

## Agent Types

| Type | Active Status | System Prompt Focus | Use Case |
|---|---|---|---|
| `planner` | `planning` | JSON plan output | Analyzes task, outputs structured JSON with sub-tasks |
| `coder` | `executing` | Write/edit code | Writes, edits, creates code files |
| `researcher` | `executing` | Investigate, gather info | Reads codebase, provides analysis |
| `reviewer` | `reviewing` | Check quality, find bugs | Reviews code quality, security, best practices |

## Agent Lifecycle

```
idle → planning|executing|reviewing → complete|error|cancelled
```

Terminal states: `complete`, `error`, `cancelled` (no further transitions).

## Planner JSON Format

The planner agent outputs JSON (may be wrapped in markdown code fences). The orchestrator handles three parsing strategies: direct JSON.parse, regex extraction from code blocks, and brace-matching.

```json
{
  "summary": "Brief summary of the plan",
  "tasks": [
    {
      "agentType": "coder|researcher|reviewer",
      "title": "Short title",
      "description": "Detailed task description"
    }
  ]
}
```

## Database Schema (SQLite)

4 tables: `sessions`, `agents`, `context_entries`, `edges`. Foreign keys enabled. WAL mode. DB stored at `app.getPath('userData')/agent-flow.db`.

- `prompt-root` is a UI-only node ID (not stored in DB) — edges from prompt-root are emitted to renderer but not persisted.

## Styling Conventions

- **Dark theme**: Background `#0a0a0f`, cards `#13131d`, borders `#252538`
- **Status colors**: idle=`#6b7280`, planning=`#a78bfa`, executing=`#60a5fa`, reviewing=`#fbbf24`, complete=`#34d399`, error=`#f87171`
- **Inline styles for colors** in React Flow nodes (Tailwind for layout/spacing)
- **macOS title bar**: `titleBarStyle: 'hiddenInset'` with `-webkit-app-region: drag`

## Known Issues / Technical Debt

1. **Duplicate type definitions**: `electron/lib/agents/types.ts` and `src/lib/types.ts` define the same IPC event interfaces separately. Should be a shared types package.
2. **Unused dependencies**: `drizzle-orm`, `drizzle-kit`, `react-markdown` are in package.json but never imported. Should be removed.
3. **`as unknown as AgentNodeData` casts**: React Flow's generic typing requires double-casting in multiple components. Consider using typed node helpers.
4. **No error boundary**: React errors in nodes crash the canvas silently.
5. **No session reload**: Sessions are persisted to SQLite but there's no UI to reload past sessions.
6. **5-minute timeout**: Agent processes are killed after 5 minutes. Complex tasks may need longer.
7. **Output stored fully in DB**: Large outputs accumulate in the agents table. Consider truncation or external storage.

## Debug Logging

The app logs extensively with prefixes for easy filtering:
- `[Main]` — Electron main process lifecycle
- `[IPC]` — IPC handler calls and results
- `[Orchestrator]` — Agent spawning, planner parsing, task distribution
- `[ClaudeRunner]` — CLI binary resolution, process spawn/stdout/stderr/close
- `[Agent <id>]` — Per-agent stdout chunks, stderr, exit codes
- `[AgentStream]` — Renderer-side IPC event reception (visible in DevTools)
- `[ClaudeCheck]` — Claude CLI availability check
- `[PromptNode]` — Submit button clicks and results

In dev mode (`pnpm dev`), DevTools open automatically in detached mode.

// Renderer-side type definitions (duplicated from electron/lib/agents/types.ts
// to avoid cross-boundary imports that break tsconfig.web.json project scope)

export type AgentType = 'planner' | 'coder' | 'researcher' | 'reviewer'

export type AgentStatus = 'idle' | 'planning' | 'executing' | 'reviewing' | 'complete' | 'error' | 'cancelled'

export interface AgentSpawnedEvent {
  id: string
  sessionId: string
  type: AgentType
  title: string
  parentId: string | null
  positionX: number
  positionY: number
}

export interface AgentStatusEvent {
  agentId: string
  status: AgentStatus
}

export interface AgentOutputEvent {
  agentId: string
  delta: string
  accumulated: string
}

export interface AgentCompleteEvent {
  agentId: string
  output: string
}

export interface AgentErrorEvent {
  agentId: string
  error: string
}

export interface EdgeCreatedEvent {
  edgeId: string
  sourceId: string
  targetId: string
  label: string
}

export interface AgentNodeData extends Record<string, unknown> {
  id: string
  sessionId: string
  type: AgentType
  status: AgentStatus
  title: string
  output: string
  parentId: string | null
}

export interface AgentAPI {
  submitPrompt: (prompt: string, projectDir?: string) => Promise<{ sessionId?: string; error?: string }>
  cancelAgent: (agentId: string) => Promise<void>
  getContext: (sessionId: string) => Promise<unknown[]>
  checkClaude: () => Promise<{ available: boolean; version: string | null }>
  selectFolder: () => Promise<string | null>

  onAgentSpawned: (cb: (data: unknown) => void) => () => void
  onAgentStatus: (cb: (data: unknown) => void) => () => void
  onAgentOutput: (cb: (data: unknown) => void) => () => void
  onAgentComplete: (cb: (data: unknown) => void) => () => void
  onAgentError: (cb: (data: unknown) => void) => () => void
  onEdgeCreated: (cb: (data: unknown) => void) => () => void
}

declare global {
  interface Window {
    agentAPI: AgentAPI
  }
}

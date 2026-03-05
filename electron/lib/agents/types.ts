export type AgentType = 'planner' | 'coder' | 'researcher' | 'reviewer'

export type AgentStatus = 'idle' | 'planning' | 'executing' | 'reviewing' | 'complete' | 'error' | 'cancelled'

export type ContextEntryType = 'fact' | 'decision' | 'code' | 'plan' | 'research'

export interface AgentConfig {
  id: string
  sessionId: string
  parentId: string | null
  type: AgentType
  title: string
  input: string
  cwd?: string
}

export interface AgentState {
  id: string
  sessionId: string
  parentId: string | null
  type: AgentType
  status: AgentStatus
  title: string
  input: string
  output: string
  positionX: number
  positionY: number
  createdAt: number
  completedAt: number | null
}

export interface PlannerTask {
  agentType: AgentType
  title: string
  description: string
  dependsOn: string[]
}

export interface PlannerOutput {
  summary: string
  tasks: PlannerTask[]
}

export interface ContextEntry {
  id: string
  sessionId: string
  agentId: string
  key: string
  value: string
  type: ContextEntryType
  createdAt: number
}

export interface EdgeData {
  id: string
  sessionId: string
  sourceAgentId: string
  targetAgentId: string
  label: string
}

export interface SessionData {
  id: string
  rootPrompt: string
  projectDir: string | null
  status: 'active' | 'complete' | 'error'
  createdAt: number
  updatedAt: number
}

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

export interface SpawnAgentConfig {
  sessionId: string
  parentId: string | null
  type: AgentType
  title: string
  input: string
  positionX: number
  positionY: number
  cwd?: string
}

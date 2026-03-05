import type { AgentStatus, AgentType } from './types'

const TRANSITIONS: Record<AgentStatus, AgentStatus[]> = {
  idle: ['planning', 'executing', 'reviewing'],
  planning: ['complete', 'error', 'cancelled'],
  executing: ['complete', 'error', 'cancelled'],
  reviewing: ['complete', 'error', 'cancelled'],
  complete: [],
  error: [],
  cancelled: []
}

const TYPE_TO_ACTIVE_STATUS: Record<AgentType, AgentStatus> = {
  planner: 'planning',
  coder: 'executing',
  researcher: 'executing',
  reviewer: 'reviewing'
}

export function getActiveStatus(type: AgentType): AgentStatus {
  return TYPE_TO_ACTIVE_STATUS[type]
}

export function canTransition(from: AgentStatus, to: AgentStatus): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false
}

export function isTerminal(status: AgentStatus): boolean {
  return TRANSITIONS[status]?.length === 0
}

export function isActive(status: AgentStatus): boolean {
  return status === 'planning' || status === 'executing' || status === 'reviewing'
}

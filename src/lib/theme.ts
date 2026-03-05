import type { AgentType, AgentStatus } from './types'

export const bg = {
  app:      '#0a0a0f',
  panel:    '#0d0d14',
  card:     '#13131d',
  elevated: '#16162a',
  surface:  '#1a1a28',
  inset:    '#1f1f2e',
} as const

export const border = {
  default:   '#252538',
  secondary: '#2d2d4a',
  muted:     '#374151',
  hover:     '#3a3a50',
} as const

export const text = {
  primary:   '#e4e4ef',
  secondary: '#c4c4d4',
  muted:     '#8888a0',
  dim:       '#6b7280',
  faint:     '#4a4a60',
} as const

export const brand = {
  primary:      '#6366f1',
  primaryLight: '#818cf8',
  violet:       '#8b5cf6',
  violetDark:   '#7c3aed',
} as const

export const status: Record<AgentStatus, { dot: string; border: string; glow: string; label: string }> = {
  idle:      { dot: '#6b7280', border: '#374151', glow: 'transparent', label: 'Wartend' },
  planning:  { dot: '#a78bfa', border: '#7c3aed', glow: '#7c3aed30', label: 'Planung...' },
  executing: { dot: '#60a5fa', border: '#3b82f6', glow: '#3b82f630', label: 'Arbeitet...' },
  reviewing: { dot: '#fbbf24', border: '#d97706', glow: '#d9770630', label: 'Pr\u00fcfung...' },
  complete:  { dot: '#34d399', border: '#059669', glow: 'transparent', label: 'Fertig' },
  error:     { dot: '#f87171', border: '#dc2626', glow: '#dc262630', label: 'Fehler' },
  cancelled: { dot: '#6b7280', border: '#374151', glow: 'transparent', label: 'Abgebrochen' },
}

export const agentAccent: Record<AgentType, string> = {
  planner:    '#a78bfa',
  coder:      '#60a5fa',
  researcher: '#fbbf24',
  reviewer:   '#34d399',
}

export const contextColor: Record<string, string> = {
  fact:     '#60a5fa',
  decision: '#a78bfa',
  code:     '#34d399',
  plan:     '#818cf8',
  research: '#fbbf24',
}

export const colors = { bg, border, text, brand, status, agentAccent, contextColor } as const

import { useEffect } from 'react'
import { useAgentStore } from '../store/agent-store'
import type {
  AgentSpawnedEvent,
  AgentStatusEvent,
  AgentOutputEvent,
  AgentCompleteEvent,
  AgentErrorEvent,
  EdgeCreatedEvent,
} from '../types'

export function useAgentStream(): void {
  const handleAgentSpawned = useAgentStore((s) => s.handleAgentSpawned)
  const handleAgentStatus = useAgentStore((s) => s.handleAgentStatus)
  const handleAgentOutput = useAgentStore((s) => s.handleAgentOutput)
  const handleAgentComplete = useAgentStore((s) => s.handleAgentComplete)
  const handleAgentError = useAgentStore((s) => s.handleAgentError)
  const handleEdgeCreated = useAgentStore((s) => s.handleEdgeCreated)

  useEffect(() => {
    const api = window.agentAPI
    if (!api) return

    const cleanups = [
      api.onAgentSpawned((data) => handleAgentSpawned(data as AgentSpawnedEvent)),
      api.onAgentStatus((data) => handleAgentStatus(data as AgentStatusEvent)),
      api.onAgentOutput((data) => handleAgentOutput(data as AgentOutputEvent)),
      api.onAgentComplete((data) => handleAgentComplete(data as AgentCompleteEvent)),
      api.onAgentError((data) => handleAgentError(data as AgentErrorEvent)),
      api.onEdgeCreated((data) => handleEdgeCreated(data as EdgeCreatedEvent)),
    ]

    return () => { cleanups.forEach((cleanup) => cleanup()) }
  }, [handleAgentSpawned, handleAgentStatus, handleAgentOutput, handleAgentComplete, handleAgentError, handleEdgeCreated])
}

export function useClaudeCheck(): void {
  const setClaudeStatus = useAgentStore((s) => s.setClaudeStatus)

  useEffect(() => {
    window.agentAPI?.checkClaude().then(setClaudeStatus)
  }, [setClaudeStatus])
}

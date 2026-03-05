import { getDb } from '../db/client'
import { calculateRadialPositions } from '../layout/radial'
import type { ContextManager } from './context-manager'
import type { PlannerOutput, SpawnAgentConfig } from './types'

const CHILD_RING_RADIUS = 320

interface PlannerPositionRow {
  position_x: number
  position_y: number
}

export function parsePlannerOutput(output: string): PlannerOutput | null {
  try {
    return JSON.parse(output.trim())
  } catch {}

  const jsonMatch = output.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/)
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[1].trim())
    } catch {}
  }

  const braceMatch = output.match(/\{[\s\S]*?"tasks"\s*:\s*\[[\s\S]*?\]\s*\}/)
  if (braceMatch) {
    try {
      return JSON.parse(braceMatch[0])
    } catch {}
  }

  return null
}

export function handlePlannerOutput(
  plannerId: string,
  sessionId: string,
  output: string,
  contextManager: ContextManager,
  spawnAgent: (config: SpawnAgentConfig) => Promise<string>,
  cwd?: string,
): void {
  try {
    const plan = parsePlannerOutput(output)
    if (!plan?.tasks?.length) return

    contextManager.addEntry(sessionId, plannerId, 'plan_summary', plan.summary, 'plan')

    const db = getDb()
    const planner = db.prepare(
      'SELECT position_x, position_y FROM agents WHERE id = ?',
    ).get(plannerId) as PlannerPositionRow | undefined

    if (!planner) return

    const positions = calculateRadialPositions(
      planner.position_x,
      planner.position_y,
      plan.tasks.length,
      CHILD_RING_RADIUS,
    )

    const tasks = plan.tasks.slice(0, 5)
    tasks.forEach((task, index) => {
      const pos = positions[index]
      spawnAgent({
        sessionId,
        parentId: plannerId,
        type: task.agentType,
        title: task.title,
        input: task.description,
        positionX: pos.x,
        positionY: pos.y,
        cwd,
      })
    })
  } catch (err) {
    console.error('[Orchestrator] Failed to parse planner output:', err)
  }
}

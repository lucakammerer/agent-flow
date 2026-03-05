import { BrowserWindow } from 'electron'
import { nanoid } from 'nanoid'
import { ClaudeRunner } from './claude-runner'
import { ContextManager } from './context-manager'
import { getActiveStatus } from './state-machine'
import { getSystemPrompt, buildPlannerPrompt } from './prompts'
import { getDb } from '../db/client'
import { handlePlannerOutput } from './plan-handler'
import type {
  AgentStatus,
  SpawnAgentConfig,
  AgentSpawnedEvent,
  AgentStatusEvent,
  AgentOutputEvent,
  AgentCompleteEvent,
  AgentErrorEvent,
  EdgeCreatedEvent,
} from './types'

const MAX_PARALLEL_AGENTS = 5
const PLANNER_OFFSET_Y = 280

export class Orchestrator {
  private window: BrowserWindow
  private runner: ClaudeRunner
  private contextManager: ContextManager
  private activeAgents = new Set<string>()

  constructor(window: BrowserWindow) {
    this.window = window
    this.runner = new ClaudeRunner()
    this.contextManager = new ContextManager()
  }

  async submitPrompt(prompt: string, projectDir?: string): Promise<string> {
    const sessionId = nanoid()
    const db = getDb()

    db.prepare(`
      INSERT INTO sessions (id, root_prompt, project_dir, status, created_at, updated_at)
      VALUES (?, ?, ?, 'active', ?, ?)
    `).run(sessionId, prompt, projectDir || null, Date.now(), Date.now())

    const plannerX = -90
    const plannerY = -120 + PLANNER_OFFSET_Y

    await this.spawnAgent({
      sessionId,
      parentId: null,
      type: 'planner',
      title: 'Planning',
      input: prompt,
      positionX: plannerX,
      positionY: plannerY,
      cwd: projectDir,
    })

    return sessionId
  }

  private async spawnAgent(config: SpawnAgentConfig): Promise<string> {
    const agentId = nanoid()
    const db = getDb()

    db.prepare(`
      INSERT INTO agents (id, session_id, parent_id, type, status, title, input, output, position_x, position_y, created_at)
      VALUES (?, ?, ?, ?, 'idle', ?, ?, '', ?, ?, ?)
    `).run(
      agentId, config.sessionId, config.parentId, config.type,
      config.title, config.input, config.positionX, config.positionY, Date.now(),
    )

    const edgeId = nanoid()
    const sourceId = config.parentId || 'prompt-root'

    if (config.parentId) {
      db.prepare(`
        INSERT INTO edges (id, session_id, source_agent_id, target_agent_id, label)
        VALUES (?, ?, ?, ?, ?)
      `).run(edgeId, config.sessionId, config.parentId, agentId, config.type)
    }

    this.emit<EdgeCreatedEvent>('edge:created', {
      edgeId,
      sourceId,
      targetId: agentId,
      label: config.type,
    })

    this.emit<AgentSpawnedEvent>('agent:spawned', {
      id: agentId,
      sessionId: config.sessionId,
      type: config.type,
      title: config.title,
      parentId: config.parentId,
      positionX: config.positionX,
      positionY: config.positionY,
    })

    this.executeAgent(agentId, config)

    return agentId
  }

  private async executeAgent(agentId: string, config: SpawnAgentConfig): Promise<void> {
    if (this.activeAgents.size >= MAX_PARALLEL_AGENTS) {
      setTimeout(() => this.executeAgent(agentId, config), 2000)
      return
    }

    this.activeAgents.add(agentId)
    this.updateAgentStatus(agentId, getActiveStatus(config.type))

    const contextPrompt = this.contextManager.buildContextPrompt(config.sessionId)
    const systemPrompt = getSystemPrompt(config.type) + contextPrompt
    const prompt = config.type === 'planner'
      ? buildPlannerPrompt(config.input)
      : config.input

    let accumulated = ''

    await this.runner.run(agentId, {
      prompt,
      systemPrompt,
      cwd: config.cwd,
      onOutput: (delta) => {
        accumulated += delta
        this.updateAgentOutput(agentId, accumulated)
        this.emit<AgentOutputEvent>('agent:output', { agentId, delta, accumulated })
      },
      onComplete: (fullOutput) => {
        this.activeAgents.delete(agentId)
        this.updateAgentOutput(agentId, fullOutput)
        this.updateAgentStatus(agentId, 'complete')
        this.emit<AgentCompleteEvent>('agent:complete', { agentId, output: fullOutput })

        this.contextManager.addEntry(
          config.sessionId, agentId, `${config.type}_output`,
          fullOutput.substring(0, 2000),
          config.type === 'planner' ? 'plan' : config.type === 'researcher' ? 'research' : 'code',
        )

        if (config.type === 'planner') {
          handlePlannerOutput(
            agentId, config.sessionId, fullOutput,
            this.contextManager, (cfg) => this.spawnAgent(cfg), config.cwd,
          )
        }
      },
      onError: (error) => {
        this.activeAgents.delete(agentId)
        this.updateAgentOutput(agentId, `Error: ${error}`)
        this.updateAgentStatus(agentId, 'error')
        this.emit<AgentOutputEvent>('agent:output', {
          agentId, delta: `Error: ${error}`, accumulated: `Error: ${error}`,
        })
        this.emit<AgentErrorEvent>('agent:error', { agentId, error })
      },
    })
  }

  private updateAgentStatus(agentId: string, status: AgentStatus): void {
    const db = getDb()
    if (status === 'complete' || status === 'error' || status === 'cancelled') {
      db.prepare('UPDATE agents SET status = ?, completed_at = ? WHERE id = ?')
        .run(status, Date.now(), agentId)
    } else {
      db.prepare('UPDATE agents SET status = ? WHERE id = ?').run(status, agentId)
    }
    this.emit<AgentStatusEvent>('agent:status', { agentId, status })
  }

  private updateAgentOutput(agentId: string, output: string): void {
    getDb().prepare('UPDATE agents SET output = ? WHERE id = ?').run(output, agentId)
  }

  cancelAgent(agentId: string): void {
    this.runner.cancel(agentId)
    this.activeAgents.delete(agentId)
    this.updateAgentStatus(agentId, 'cancelled')
  }

  cancelAll(): void {
    this.runner.cancelAll()
    this.activeAgents.clear()
  }

  private emit<T>(channel: string, data: T): void {
    if (this.window && !this.window.isDestroyed()) {
      this.window.webContents.send(channel, data)
    }
  }
}

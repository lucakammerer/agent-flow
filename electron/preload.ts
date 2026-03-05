import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron'

function createListener(channel: string) {
  return (cb: (data: unknown) => void) => {
    const handler = (_: IpcRendererEvent, data: unknown) => cb(data)
    ipcRenderer.on(channel, handler)
    return () => { ipcRenderer.removeListener(channel, handler) }
  }
}

export type AgentAPI = {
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

const api: AgentAPI = {
  submitPrompt: (prompt, projectDir) =>
    ipcRenderer.invoke('agent:submit', prompt, projectDir),

  cancelAgent: (agentId) =>
    ipcRenderer.invoke('agent:cancel', agentId),

  getContext: (sessionId) =>
    ipcRenderer.invoke('context:get', sessionId),

  checkClaude: () =>
    ipcRenderer.invoke('claude:check'),

  selectFolder: () =>
    ipcRenderer.invoke('dialog:selectFolder'),

  onAgentSpawned: createListener('agent:spawned'),
  onAgentStatus: createListener('agent:status'),
  onAgentOutput: createListener('agent:output'),
  onAgentComplete: createListener('agent:complete'),
  onAgentError: createListener('agent:error'),
  onEdgeCreated: createListener('edge:created'),
}

contextBridge.exposeInMainWorld('agentAPI', api)

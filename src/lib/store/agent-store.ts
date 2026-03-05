import { create } from 'zustand'
import { applyNodeChanges, applyEdgeChanges } from '@xyflow/react'
import type { Node, Edge, NodeChange, EdgeChange } from '@xyflow/react'
import type {
  AgentNodeData,
  AgentSpawnedEvent,
  AgentStatusEvent,
  AgentOutputEvent,
  AgentCompleteEvent,
  AgentErrorEvent,
  EdgeCreatedEvent
} from '../types'

interface AgentStore {
  nodes: Node[]
  edges: Edge[]
  selectedAgentId: string | null
  sessionId: string | null
  projectDir: string | null
  claudeStatus: { available: boolean; version: string | null } | null
  isSubmitting: boolean

  setClaudeStatus: (status: { available: boolean; version: string | null }) => void
  setProjectDir: (dir: string | null) => void
  setSelectedAgent: (id: string | null) => void
  setIsSubmitting: (v: boolean) => void
  setSessionId: (id: string | null) => void

  handleAgentSpawned: (event: AgentSpawnedEvent) => void
  handleAgentStatus: (event: AgentStatusEvent) => void
  handleAgentOutput: (event: AgentOutputEvent) => void
  handleAgentComplete: (event: AgentCompleteEvent) => void
  handleAgentError: (event: AgentErrorEvent) => void
  handleEdgeCreated: (event: EdgeCreatedEvent) => void

  onNodesChange: (changes: NodeChange<Node>[]) => void
  onEdgesChange: (changes: EdgeChange<Edge>[]) => void

  reset: () => void
}

export const useAgentStore = create<AgentStore>((set) => ({
  nodes: [],
  edges: [],
  selectedAgentId: null,
  sessionId: null,
  projectDir: null,
  claudeStatus: null,
  isSubmitting: false,

  setClaudeStatus: (status) => set({ claudeStatus: status }),
  setProjectDir: (dir) => set({ projectDir: dir }),
  setSelectedAgent: (id) => set({ selectedAgentId: id }),
  setIsSubmitting: (v) => set({ isSubmitting: v }),
  setSessionId: (id) => set({ sessionId: id }),

  handleAgentSpawned: (event) => {
    const newNode: Node = {
      id: event.id,
      type: 'agentNode',
      position: { x: event.positionX, y: event.positionY },
      data: {
        id: event.id,
        sessionId: event.sessionId,
        type: event.type,
        status: 'idle',
        title: event.title,
        output: '',
        parentId: event.parentId
      }
    }

    set((state) => ({
      nodes: [...state.nodes, newNode],
      sessionId: event.sessionId
    }))
  },

  handleAgentStatus: (event) => {
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === event.agentId
          ? { ...node, data: { ...node.data, status: event.status } }
          : node
      )
    }))
  },

  handleAgentOutput: (event) => {
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === event.agentId
          ? { ...node, data: { ...node.data, output: event.accumulated } }
          : node
      )
    }))
  },

  handleAgentComplete: (event) => {
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === event.agentId
          ? { ...node, data: { ...node.data, status: 'complete', output: event.output } }
          : node
      )
    }))
  },

  handleAgentError: (event) => {
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === event.agentId
          ? { ...node, data: { ...node.data, status: 'error' } }
          : node
      )
    }))
  },

  handleEdgeCreated: (event) => {
    const newEdge: Edge = {
      id: event.edgeId,
      source: event.sourceId,
      target: event.targetId,
      type: 'animatedEdge',
      label: event.label,
      animated: true
    }

    set((state) => ({
      edges: [...state.edges, newEdge]
    }))
  },

  onNodesChange: (changes) => {
    set((state) => ({
      nodes: applyNodeChanges(changes, state.nodes)
    }))
  },

  onEdgesChange: (changes) => {
    set((state) => ({
      edges: applyEdgeChanges(changes, state.edges)
    }))
  },

  reset: () => set({
    nodes: [],
    edges: [],
    selectedAgentId: null,
    sessionId: null,
    isSubmitting: false
  })
}))

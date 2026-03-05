import { useCallback, useMemo } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { useAgentStore } from '@/lib/store/agent-store'
import { useAgentStream, useClaudeCheck } from '@/lib/ipc/hooks'
import { PromptNode } from './nodes/PromptNode'
import { AgentNode } from './nodes/AgentNode'
import { AnimatedEdge } from './edges/AnimatedEdge'
import { bg, border, brand, status } from '@/lib/theme'
import type { Node } from '@xyflow/react'
import type { AgentNodeData } from '@/lib/types'

const nodeTypes = {
  promptNode: PromptNode,
  agentNode: AgentNode,
}

const edgeTypes = {
  animatedEdge: AnimatedEdge,
}

const PROMPT_NODE = {
  id: 'prompt-root',
  type: 'promptNode' as const,
  position: { x: -220, y: -120 },
  data: {},
  draggable: true,
  selectable: false,
}

export function AgentCanvas() {
  useAgentStream()
  useClaudeCheck()

  const storeNodes = useAgentStore((s) => s.nodes)
  const edges = useAgentStore((s) => s.edges)
  const onNodesChange = useAgentStore((s) => s.onNodesChange)
  const onEdgesChange = useAgentStore((s) => s.onEdgesChange)
  const setSelectedAgent = useAgentStore((s) => s.setSelectedAgent)

  const nodes = useMemo(() => [PROMPT_NODE, ...storeNodes], [storeNodes])

  const onPaneClick = useCallback(() => {
    setSelectedAgent(null)
  }, [setSelectedAgent])

  const miniMapNodeColor = useCallback((node: Node) => {
    const data = node.data as AgentNodeData | undefined
    if (!data?.status) return brand.primary
    switch (data.status) {
      case 'complete': return status.complete.dot
      case 'error': return status.error.dot
      case 'planning':
      case 'executing': return brand.primary
      case 'reviewing': return status.reviewing.dot
      default: return border.muted
    }
  }, [])

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onPaneClick={onPaneClick}
        fitView
        fitViewOptions={{ padding: 0.4, maxZoom: 1 }}
        minZoom={0.15}
        maxZoom={2}
        defaultEdgeOptions={{ type: 'animatedEdge' }}
        proOptions={{ hideAttribution: true }}
        nodesDraggable
        panOnDrag
        zoomOnScroll
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={28}
          size={1}
          color={bg.inset}
        />
        <Controls
          position="bottom-left"
          showInteractive={false}
          style={{ marginBottom: 8, marginLeft: 8 }}
        />
        <MiniMap
          position="bottom-right"
          nodeStrokeWidth={3}
          nodeColor={miniMapNodeColor}
          maskColor={`rgba(10, 10, 15, 0.85)`}
          style={{
            marginBottom: 8,
            marginRight: 8,
            background: bg.panel,
            border: `1px solid ${border.default}`,
            borderRadius: 10,
          }}
        />
      </ReactFlow>
    </div>
  )
}

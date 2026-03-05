import { ReactFlowProvider } from '@xyflow/react'
import { AgentCanvas } from './components/canvas/AgentCanvas'
import { StatusBar } from './components/status/StatusBar'
import { AgentDetailPanel } from './components/panels/AgentDetailPanel'
import { ContextPanel } from './components/panels/ContextPanel'
import { useAgentStore } from './lib/store/agent-store'
import { bg, border, text } from './lib/theme'

export default function App() {
  const selectedAgentId = useAgentStore((s) => s.selectedAgentId)

  return (
    <div className="h-screen w-screen flex flex-col" style={{ background: bg.app }}>
      {/* Title bar drag region (macOS) */}
      <div
        className="drag-region shrink-0 flex items-center px-20"
        style={{ height: 44, borderBottom: `1px solid ${border.default}` }}
      >
        <span className="no-drag text-xs font-medium" style={{ color: text.faint }}>
          Agent Flow IDE
        </span>
      </div>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 relative">
          <ReactFlowProvider>
            <AgentCanvas />
          </ReactFlowProvider>
          <ContextPanel />
        </div>

        {selectedAgentId && (
          <AgentDetailPanel agentId={selectedAgentId} />
        )}
      </div>

      <StatusBar />
    </div>
  )
}

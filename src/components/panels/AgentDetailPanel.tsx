import { useCallback } from 'react'
import { useAgentStore } from '@/lib/store/agent-store'
import { bg, text, status } from '@/lib/theme'
import type { AgentNodeData, AgentStatus, AgentType } from '@/lib/types'

const STATUS_LABELS: Record<AgentStatus, string> = {
  idle: 'Inaktiv',
  planning: 'Planung...',
  executing: 'Ausf\u00fchrung...',
  reviewing: 'Pr\u00fcfung...',
  complete: 'Abgeschlossen',
  error: 'Fehler',
  cancelled: 'Abgebrochen',
}

export function AgentDetailPanel({ agentId }: { agentId: string }) {
  const node = useAgentStore((s) => s.nodes.find((n) => n.id === agentId))
  const setSelectedAgent = useAgentStore((s) => s.setSelectedAgent)

  const handleClose = useCallback(() => setSelectedAgent(null), [setSelectedAgent])

  const handleCancel = useCallback(() => {
    window.agentAPI.cancelAgent(agentId)
  }, [agentId])

  if (!node) return null

  const data = node.data as AgentNodeData
  const isActive = data.status === 'planning' || data.status === 'executing' || data.status === 'reviewing'
  const sc = status[data.status]

  return (
    <div
      className="shrink-0 flex flex-col overflow-hidden"
      style={{
        width: 400,
        background: bg.panel,
        borderLeft: `1px solid ${bg.surface}`,
      }}
    >
      <div className="p-4 flex items-start justify-between" style={{ borderBottom: `1px solid ${bg.surface}` }}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="min-w-0">
            <h3 className="text-[13px] font-semibold truncate" style={{ color: text.primary }}>
              {data.title}
            </h3>
            <div className="flex items-center gap-2 mt-0.5">
              <div
                className={isActive ? 'animate-pulse' : ''}
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: sc.dot,
                }}
              />
              <span className="text-[11px] capitalize" style={{ color: text.dim }}>
                {data.type} · {STATUS_LABELS[data.status]}
              </span>
            </div>
          </div>
        </div>
        <button
          onClick={handleClose}
          className="p-1 rounded-md transition-colors"
          style={{ color: text.faint }}
          onMouseEnter={(e) => (e.currentTarget.style.color = text.primary)}
          onMouseLeave={(e) => (e.currentTarget.style.color = text.faint)}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M3 3L11 11M11 3L3 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {isActive && (
        <div className="px-4 py-3" style={{ borderBottom: `1px solid ${bg.surface}` }}>
          <button
            onClick={handleCancel}
            className="w-full py-2 rounded-lg text-xs font-medium transition-colors"
            style={{
              background: `${status.error.dot}10`,
              border: `1px solid ${status.error.dot}30`,
              color: status.error.dot,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = `${status.error.dot}20`)}
            onMouseLeave={(e) => (e.currentTarget.style.background = `${status.error.dot}10`)}
          >
            Agent stoppen
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4">
        {data.output ? (
          <pre
            className="whitespace-pre-wrap wrap-break-word"
            style={{
              fontSize: 12,
              lineHeight: 1.7,
              color: text.secondary,
              fontFamily: "'SF Mono', 'Fira Code', 'JetBrains Mono', monospace",
            }}
          >
            {data.output}
          </pre>
        ) : (
          <div className="flex flex-col items-center justify-center h-32 gap-2">
            {isActive ? (
              <>
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="rounded-full"
                      style={{
                        width: 5,
                        height: 5,
                        background: sc.dot,
                        animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
                      }}
                    />
                  ))}
                </div>
                <span className="text-[11px]" style={{ color: text.faint }}>
                  Warte auf Ausgabe...
                </span>
              </>
            ) : (
              <span className="text-[11px]" style={{ color: text.faint }}>
                Noch keine Ausgabe
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

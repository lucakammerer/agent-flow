import { useState, useEffect, useCallback } from 'react'
import { useAgentStore } from '@/lib/store/agent-store'
import { bg, border, text, brand, contextColor } from '@/lib/theme'

interface ContextEntry {
  id: string
  session_id: string
  agent_id: string
  key: string
  value: string
  type: string
  created_at: number
}

export function ContextPanel() {
  const sessionId = useAgentStore((s) => s.sessionId)
  const [entries, setEntries] = useState<ContextEntry[]>([])
  const [isOpen, setIsOpen] = useState(false)

  const fetchContext = useCallback(async () => {
    if (!sessionId) return
    try {
      const data = await window.agentAPI.getContext(sessionId) as ContextEntry[]
      setEntries(data)
    } catch {}
  }, [sessionId])

  useEffect(() => {
    if (isOpen && sessionId) {
      fetchContext()
      const interval = setInterval(fetchContext, 3000)
      return () => clearInterval(interval)
    }
  }, [isOpen, sessionId, fetchContext])

  if (!sessionId) return null

  return (
    <div className="absolute top-3 right-3 z-10">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all"
        style={{
          background: isOpen ? bg.surface : bg.card,
          border: `1px solid ${isOpen ? brand.primary : border.default}`,
          color: isOpen ? brand.primaryLight : text.dim,
        }}
      >
        Kontext{entries.length > 0 && ` (${entries.length})`}
      </button>

      {isOpen && (
        <div
          className="mt-2 overflow-hidden"
          style={{
            width: 360,
            maxHeight: 420,
            background: bg.panel,
            border: `1px solid ${bg.surface}`,
            borderRadius: 12,
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          }}
        >
          <div className="px-3.5 py-2.5" style={{ borderBottom: `1px solid ${bg.surface}` }}>
            <h4 className="text-[11px] font-semibold" style={{ color: text.dim }}>
              GEMEINSAMER KONTEXT
            </h4>
          </div>
          <div className="p-3 space-y-2 overflow-y-auto" style={{ maxHeight: 370 }}>
            {entries.length === 0 ? (
              <p className="text-[11px] py-4 text-center" style={{ color: text.faint }}>
                Noch keine Kontexteintr\u00e4ge
              </p>
            ) : (
              entries.map((entry) => (
                <div
                  key={entry.id}
                  className="p-2.5 rounded-lg"
                  style={{ background: bg.app, border: `1px solid ${bg.surface}` }}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span
                      className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                      style={{
                        color: contextColor[entry.type] || text.dim,
                        background: `${contextColor[entry.type] || text.dim}15`,
                      }}
                    >
                      {entry.type}
                    </span>
                    <span className="text-[10px] truncate" style={{ color: text.faint }}>
                      {entry.key}
                    </span>
                  </div>
                  <p
                    className="line-clamp-4 whitespace-pre-wrap"
                    style={{
                      fontSize: 11,
                      lineHeight: 1.5,
                      color: text.muted,
                      fontFamily: "'SF Mono', monospace",
                    }}
                  >
                    {entry.value}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

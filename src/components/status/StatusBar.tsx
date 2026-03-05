import { useAgentStore } from '@/lib/store/agent-store'
import { bg, text, brand, status } from '@/lib/theme'

export function StatusBar() {
  const claudeStatus = useAgentStore((s) => s.claudeStatus)
  const nodes = useAgentStore((s) => s.nodes)
  const projectDir = useAgentStore((s) => s.projectDir)

  const activeCount = nodes.filter((n) => {
    const s = n.data?.status
    return s === 'planning' || s === 'executing' || s === 'reviewing'
  }).length

  const completedCount = nodes.filter((n) => n.data?.status === 'complete').length
  const errorCount = nodes.filter((n) => n.data?.status === 'error').length

  return (
    <div
      className="h-8 shrink-0 flex items-center justify-between px-4 select-none"
      style={{ background: bg.panel, borderTop: `1px solid ${bg.surface}` }}
    >
      <div className="flex items-center gap-5">
        <div className="flex items-center gap-2">
          <div
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: claudeStatus === null ? text.dim : claudeStatus.available ? status.complete.dot : status.error.dot,
              boxShadow: claudeStatus?.available ? `0 0 6px ${status.complete.dot}60` : undefined,
            }}
          />
          <span style={{ fontSize: 11, color: text.dim }}>
            {claudeStatus === null
              ? 'Pr\u00fcfe...'
              : claudeStatus.available
              ? `Claude ${claudeStatus.version}`
              : 'Claude CLI nicht gefunden'}
          </span>
        </div>

        {projectDir && (
          <span className="truncate" style={{ fontSize: 11, color: text.faint, maxWidth: 220 }}>
            {projectDir}
          </span>
        )}
      </div>

      <div className="flex items-center gap-4" style={{ fontSize: 11 }}>
        {activeCount > 0 && (
          <span className="flex items-center gap-1.5" style={{ color: brand.primaryLight }}>
            <span className="inline-block w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: brand.primaryLight }} />
            {activeCount} aktiv
          </span>
        )}
        {completedCount > 0 && (
          <span style={{ color: status.complete.dot }}>
            {completedCount} fertig
          </span>
        )}
        {errorCount > 0 && (
          <span style={{ color: status.error.dot }}>
            {errorCount} fehlgeschlagen
          </span>
        )}
        {nodes.length > 0 && (
          <span style={{ color: text.faint }}>
            {nodes.length} Agenten
          </span>
        )}
      </div>
    </div>
  )
}

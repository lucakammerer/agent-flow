import { memo, useCallback } from 'react'
import { Handle, Position } from '@xyflow/react'
import type { NodeProps } from '@xyflow/react'
import type { AgentNodeData, AgentType, AgentStatus } from '@/lib/types'
import { useAgentStore } from '@/lib/store/agent-store'
import { bg, text, brand, status, agentAccent } from '@/lib/theme'

const TYPE_CONFIG: Record<AgentType, { label: string }> = {
  planner: { label: 'Planer' },
  coder: { label: 'Coder' },
  researcher: { label: 'Forscher' },
  reviewer: { label: 'Pr\u00fcfer' },
}

function isActive(s: AgentStatus): boolean {
  return s === 'planning' || s === 'executing' || s === 'reviewing'
}

function AgentNodeComponent({ data: rawData }: NodeProps) {
  const data = rawData as AgentNodeData
  const setSelectedAgent = useAgentStore((s) => s.setSelectedAgent)
  const selectedAgentId = useAgentStore((s) => s.selectedAgentId)
  const isSelected = selectedAgentId === data.id
  const running = isActive(data.status)
  const typeConf = TYPE_CONFIG[data.type]
  const accent = agentAccent[data.type]
  const sc = status[data.status]

  const handleClick = useCallback(() => {
    setSelectedAgent(isSelected ? null : data.id)
  }, [data.id, isSelected, setSelectedAgent])

  const preview = data.output
    ? data.output.substring(0, 120).replace(/\n/g, ' ') + (data.output.length > 120 ? '...' : '')
    : ''

  return (
    <div
      onClick={handleClick}
      className="cursor-pointer transition-all duration-200 group"
      style={{
        width: 260,
        background: bg.card,
        border: `1.5px solid ${sc.border}`,
        borderRadius: 14,
        padding: '14px 16px',
        boxShadow: running
          ? `0 0 20px ${sc.glow}, 0 4px 12px rgba(0,0,0,0.4)`
          : isSelected
          ? `0 0 0 2px ${brand.primary}, 0 4px 12px rgba(0,0,0,0.3)`
          : '0 2px 8px rgba(0,0,0,0.3)',
      }}
    >
      <div className="flex items-center justify-between mb-2.5">
        <div
          className="flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide uppercase"
          style={{ background: `${accent}18`, color: accent }}
        >
          <span>{typeConf.label}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px]" style={{ color: sc.dot }}>
            {sc.label}
          </span>
          <div
            className={running ? 'animate-pulse' : ''}
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: sc.dot,
              boxShadow: running ? `0 0 6px ${sc.dot}` : undefined
            }}
          />
        </div>
      </div>

      <h3
        className="text-[13px] font-medium truncate mb-1.5"
        style={{ color: text.primary }}
      >
        {data.title}
      </h3>

      {preview ? (
        <p className="text-[11px] leading-normal font-mono" style={{ color: text.muted }}>
          {preview}
        </p>
      ) : running ? (
        <div className="flex items-center gap-2 mt-1">
          <div className="flex gap-0.5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="rounded-full"
                style={{
                  width: 4,
                  height: 4,
                  background: sc.dot,
                  animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`
                }}
              />
            ))}
          </div>
          <span className="text-[11px]" style={{ color: text.dim }}>
            Verarbeitung
          </span>
        </div>
      ) : null}

      {running && (
        <div className="mt-3 h-0.5 rounded-full overflow-hidden" style={{ background: bg.inset }}>
          <div
            className="h-full rounded-full"
            style={{
              background: `linear-gradient(90deg, ${sc.dot}, transparent)`,
              animation: 'progress-slide 2s ease-in-out infinite'
            }}
          />
        </div>
      )}

      <Handle
        type="target"
        position={Position.Top}
        className="w-2! h-2! border-0! -top-1!"
        style={{ background: sc.border }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="w-2! h-2! border-0! -bottom-1!"
        style={{ background: sc.border }}
      />
    </div>
  )
}

export const AgentNode = memo(AgentNodeComponent)

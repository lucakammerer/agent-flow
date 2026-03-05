import { useState, useCallback, useRef } from 'react'
import { Handle, Position } from '@xyflow/react'
import { useAgentStore } from '@/lib/store/agent-store'
import { bg, border, text, brand, status } from '@/lib/theme'

export function PromptNode() {
  const [prompt, setPrompt] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const projectDir = useAgentStore((s) => s.projectDir)
  const setProjectDir = useAgentStore((s) => s.setProjectDir)
  const isSubmitting = useAgentStore((s) => s.isSubmitting)
  const setIsSubmitting = useAgentStore((s) => s.setIsSubmitting)
  const setSessionId = useAgentStore((s) => s.setSessionId)
  const reset = useAgentStore((s) => s.reset)
  const claudeStatus = useAgentStore((s) => s.claudeStatus)

  const handleSubmit = useCallback(async () => {
    if (!prompt.trim() || isSubmitting || !claudeStatus?.available) return

    reset()
    setIsSubmitting(true)

    try {
      const result = await window.agentAPI.submitPrompt(prompt.trim(), projectDir || undefined)
      if (result.sessionId) {
        setSessionId(result.sessionId)
      }
      if (result.error) {
        console.error('[PromptNode] Submit error:', result.error)
      }
    } catch (err) {
      console.error('[PromptNode] Failed to submit prompt:', err)
    } finally {
      setIsSubmitting(false)
    }
  }, [prompt, projectDir, isSubmitting, claudeStatus, reset, setIsSubmitting, setSessionId])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        handleSubmit()
      }
    },
    [handleSubmit]
  )

  const handleSelectFolder = useCallback(async () => {
    const folder = await window.agentAPI.selectFolder()
    if (folder) setProjectDir(folder)
  }, [setProjectDir])

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.stopPropagation()
  }, [])

  const canSubmit = prompt.trim().length > 0 && !isSubmitting && claudeStatus?.available

  return (
    <div
      style={{
        width: 440,
        background: `linear-gradient(135deg, ${bg.elevated} 0%, ${bg.card} 100%)`,
        border: `1.5px solid ${border.secondary}`,
        borderRadius: 18,
        padding: '24px',
        boxShadow: `0 0 40px rgba(99, 102, 241, 0.08), 0 8px 32px rgba(0,0,0,0.5)`,
      }}
    >
      <div className="flex items-center gap-3 mb-5">
        <div>
          <h2 className="text-sm font-semibold" style={{ color: text.primary }}>
            Agent Flow
          </h2>
          <p className="text-[11px]" style={{ color: text.dim }}>
            Beschreibe deine Aufgabe, um Agenten zu starten
          </p>
        </div>
      </div>

      <button
        onClick={handleSelectFolder}
        className="nodrag w-full text-left px-3.5 py-2.5 mb-3 flex items-center gap-2 transition-all duration-150"
        style={{
          background: bg.panel,
          border: `1px solid ${border.default}`,
          borderRadius: 10,
          fontSize: 12,
          color: projectDir ? text.primary : text.dim,
        }}
        onMouseEnter={(e) => (e.currentTarget.style.borderColor = brand.primary)}
        onMouseLeave={(e) => (e.currentTarget.style.borderColor = border.default)}
      >
        <span className="truncate">
          {projectDir || 'Projektordner ausw\u00e4hlen...'}
        </span>
      </button>

      <div
        className="nodrag"
        onWheel={handleWheel}
        style={{
          background: bg.panel,
          border: `1px solid ${border.default}`,
          borderRadius: 12,
          padding: '2px',
          marginBottom: 12,
        }}
      >
        <textarea
          ref={textareaRef}
          className="w-full resize-none focus:outline-none"
          style={{
            height: 120,
            padding: '12px 14px',
            background: 'transparent',
            fontSize: 13,
            lineHeight: 1.6,
            color: text.primary,
            border: 'none',
          }}
          placeholder="Erstelle eine REST API mit Authentifizierung, f\u00fcge Unit-Tests hinzu..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={(e) => {
            const parent = e.currentTarget.parentElement
            if (parent) parent.style.borderColor = brand.primary
          }}
          onBlur={(e) => {
            const parent = e.currentTarget.parentElement
            if (parent) parent.style.borderColor = border.default
          }}
          disabled={isSubmitting}
        />
      </div>

      <button
        onClick={handleSubmit}
        disabled={!canSubmit}
        className="nodrag w-full py-3 text-sm font-medium transition-all duration-200"
        style={{
          background: canSubmit
            ? `linear-gradient(135deg, ${brand.primary}, ${brand.violetDark})`
            : bg.surface,
          color: canSubmit ? '#fff' : text.faint,
          border: 'none',
          borderRadius: 12,
          cursor: canSubmit ? 'pointer' : 'not-allowed',
          boxShadow: canSubmit ? '0 4px 16px rgba(99,102,241,0.25)' : 'none',
        }}
      >
        {isSubmitting ? (
          <span className="flex items-center justify-center gap-2">
            <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full" style={{ animation: 'spin 0.7s linear infinite' }} />
            Agenten werden gestartet...
          </span>
        ) : (
          <>Agenten starten <span style={{ opacity: 0.6, fontSize: 11, marginLeft: 4 }}>⌘↵</span></>
        )}
      </button>

      {claudeStatus && !claudeStatus.available && (
        <p className="mt-3 text-center text-[11px]" style={{ color: status.error.dot }}>
          Claude CLI nicht gefunden. Installiere es und f\u00fchre <code className="px-1 py-0.5 rounded" style={{ background: bg.surface }}>claude login</code> aus
        </p>
      )}

      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3! h-3! border-2! -bottom-1.5!"
        style={{ background: brand.primary, borderColor: bg.card }}
      />
    </div>
  )
}

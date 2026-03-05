import { getDb } from '../db/client'
import { nanoid } from 'nanoid'
import type { ContextEntry, ContextEntryType } from './types'

interface ContextRow {
  id: string
  session_id: string
  agent_id: string
  key: string
  value: string
  type: ContextEntryType
  created_at: number
}

export class ContextManager {
  addEntry(
    sessionId: string,
    agentId: string,
    key: string,
    value: string,
    type: ContextEntryType
  ): ContextEntry {
    const db = getDb()
    const entry: ContextEntry = {
      id: nanoid(),
      sessionId,
      agentId,
      key,
      value,
      type,
      createdAt: Date.now(),
    }

    db.prepare(`
      INSERT INTO context_entries (id, session_id, agent_id, key, value, type, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(entry.id, entry.sessionId, entry.agentId, entry.key, entry.value, entry.type, entry.createdAt)

    return entry
  }

  getSessionContext(sessionId: string): ContextEntry[] {
    const db = getDb()
    const rows = db.prepare(
      'SELECT * FROM context_entries WHERE session_id = ? ORDER BY created_at ASC',
    ).all(sessionId) as ContextRow[]

    return rows.map((r) => ({
      id: r.id,
      sessionId: r.session_id,
      agentId: r.agent_id,
      key: r.key,
      value: r.value,
      type: r.type,
      createdAt: r.created_at,
    }))
  }

  buildContextPrompt(sessionId: string): string {
    const entries = this.getSessionContext(sessionId)
    if (entries.length === 0) return ''

    const sections = entries.map((e) => `[${e.type.toUpperCase()}] ${e.key}: ${e.value}`)

    return `\n\n--- Shared Context ---\n${sections.join('\n')}\n--- End Context ---`
  }
}

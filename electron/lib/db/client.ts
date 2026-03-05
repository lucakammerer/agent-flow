import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'
import { initializeSchema } from './schema'

let db: Database.Database | null = null

export function getDb(): Database.Database {
  if (db) return db

  const dbPath = join(app.getPath('userData'), 'agent-flow.db')
  db = new Database(dbPath)

  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  initializeSchema(db)

  return db
}

export function closeDb(): void {
  if (db) {
    db.close()
    db = null
  }
}

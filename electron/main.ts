import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { execSync } from 'child_process'
import { Orchestrator } from './lib/agents/orchestrator'
import { getDb } from './lib/db/client'

let mainWindow: BrowserWindow | null = null
let orchestrator: Orchestrator | null = null

process.on('uncaughtException', (err) => {
  console.error('[Main] Uncaught exception:', err)
})
process.on('unhandledRejection', (reason) => {
  console.error('[Main] Unhandled rejection:', reason)
})

function fixPath(): void {
  const home = process.env.HOME || ''
  const extra = [
    `${home}/.local/bin`,
    '/usr/local/bin',
    '/opt/homebrew/bin',
  ]
  const current = process.env.PATH || ''
  const missing = extra.filter((p) => !current.includes(p))
  if (missing.length) {
    process.env.PATH = [...missing, current].join(':')
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    title: 'Agent Flow IDE',
    backgroundColor: '#0a0a0f',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 16 },
    webPreferences: {
      preload: join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  orchestrator = new Orchestrator(mainWindow)

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function registerIpcHandlers(): void {
  ipcMain.handle('claude:check', async () => {
    try {
      const version = execSync('claude --version', { timeout: 5000 }).toString().trim()
      return { available: true, version }
    } catch {
      return { available: false, version: null }
    }
  })

  ipcMain.handle('agent:submit', async (_event, prompt: string, projectDir?: string) => {
    if (!orchestrator) return { error: 'Orchestrator not initialized' }
    try {
      const sessionId = await orchestrator.submitPrompt(prompt, projectDir)
      return { sessionId }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      console.error('[IPC] agent:submit error:', message)
      return { error: message }
    }
  })

  ipcMain.handle('agent:cancel', async (_event, agentId: string) => {
    if (!orchestrator) return
    orchestrator.cancelAgent(agentId)
  })

  ipcMain.handle('context:get', async (_event, sessionId: string) => {
    try {
      const db = getDb()
      return db.prepare('SELECT * FROM context_entries WHERE session_id = ?').all(sessionId)
    } catch (err) {
      console.error('[IPC] context:get error:', err)
      return []
    }
  })

  ipcMain.handle('dialog:selectFolder', async () => {
    if (!mainWindow) return null
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory'],
    })
    if (result.canceled) return null
    return result.filePaths[0]
  })
}

app.whenReady().then(() => {
  fixPath()
  registerIpcHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (orchestrator) orchestrator.cancelAll()
  if (process.platform !== 'darwin') app.quit()
})

import { spawn, execSync, ChildProcess } from 'child_process'

let claudePath: string | null = null

function resolveClaudePath(): string {
  if (claudePath) return claudePath

  const candidates = [
    process.env.HOME + '/.local/bin/claude',
    '/usr/local/bin/claude',
    '/opt/homebrew/bin/claude',
  ]

  for (const p of candidates) {
    try {
      execSync(`test -x "${p}"`, { stdio: 'ignore' })
      claudePath = p
      return p
    } catch {}
  }

  try {
    claudePath = execSync('zsh -ilc "which claude" 2>/dev/null || bash -ilc "which claude" 2>/dev/null')
      .toString().trim()
    if (claudePath) return claudePath
  } catch {}

  claudePath = 'claude'
  return claudePath
}

interface ClaudeRunnerOptions {
  prompt: string
  systemPrompt: string
  cwd?: string
  onOutput: (delta: string) => void
  onComplete: (fullOutput: string) => void
  onError: (error: string) => void
}

const AGENT_TIMEOUT_MS = 5 * 60 * 1000

export class ClaudeRunner {
  private processes = new Map<string, ChildProcess>()

  async run(agentId: string, options: ClaudeRunnerOptions): Promise<void> {
    const claude = resolveClaudePath()

    const args = [
      '-p', options.prompt,
      '--system-prompt', options.systemPrompt,
      '--no-session-persistence',
    ]

    const env = { ...process.env }
    if (!env.PATH?.includes('.local/bin')) {
      env.PATH = `${process.env.HOME}/.local/bin:/usr/local/bin:/opt/homebrew/bin:${env.PATH || ''}`
    }

    const proc = spawn(claude, args, {
      cwd: options.cwd || process.cwd(),
      env,
      stdio: ['pipe', 'pipe', 'pipe'],
    })

    this.processes.set(agentId, proc)
    let accumulated = ''

    proc.stdout!.on('data', (chunk: Buffer) => {
      const text = chunk.toString()
      accumulated += text
      options.onOutput(text)
    })

    proc.stderr!.on('data', (chunk: Buffer) => {
      const text = chunk.toString().trim()
      if (text) {
        console.error(`[Agent ${agentId}] stderr:`, text.substring(0, 300))
      }
    })

    proc.stdin!.end('')

    proc.on('close', (code, signal) => {
      this.processes.delete(agentId)
      if (code === 0) {
        options.onComplete(accumulated)
      } else {
        options.onError(accumulated || `Claude CLI exited with code ${code} (signal: ${signal})`)
      }
    })

    proc.on('error', (err) => {
      this.processes.delete(agentId)
      options.onError(`Failed to start claude: ${err.message}`)
    })

    const timeout = setTimeout(() => {
      if (this.processes.has(agentId)) {
        proc.kill('SIGTERM')
      }
    }, AGENT_TIMEOUT_MS)

    proc.on('close', () => clearTimeout(timeout))
  }

  cancel(agentId: string): void {
    const proc = this.processes.get(agentId)
    if (proc) {
      proc.kill('SIGTERM')
      this.processes.delete(agentId)
    }
  }

  cancelAll(): void {
    for (const [, proc] of this.processes) {
      proc.kill('SIGTERM')
    }
    this.processes.clear()
  }

  get activeCount(): number {
    return this.processes.size
  }
}

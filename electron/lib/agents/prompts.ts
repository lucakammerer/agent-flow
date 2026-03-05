import type { AgentType } from './types'

/**
 * For the planner, we wrap the user's prompt inside our JSON-request prompt.
 * This goes into the -p flag, NOT the system prompt, because Claude Code's
 * own system prompt dominates --system-prompt.
 */
export function buildPlannerPrompt(userPrompt: string): string {
  return `Analyze this task and respond with ONLY a JSON object (no other text, no markdown code fences):

Task: "${userPrompt}"

Respond in this exact JSON format:
{"summary":"brief summary of what needs to be done","tasks":[{"agentType":"coder","title":"short title","description":"detailed description of what this agent should do"}]}

Rules:
- agentType must be one of: "coder", "researcher", "reviewer"
- Maximum 5 tasks
- Each task should be self-contained and actionable
- Use "coder" for writing/editing code
- Use "researcher" for reading code or gathering information
- Use "reviewer" for checking quality or validating output
- Be specific about file paths and expected outcomes

IMPORTANT: Output ONLY the JSON object, nothing else.`
}

const SYSTEM_PROMPTS: Record<AgentType, string> = {
  planner: 'You are a planning agent. You analyze tasks and output structured JSON plans. Output ONLY valid JSON.',

  coder: `You are a coding agent. You write, edit, and create code based on the task description.
Write clean, production-quality code. Follow existing project conventions.
Include necessary imports and type definitions. Be concise, focus on the code.`,

  researcher: `You are a research agent. You investigate codebases, gather information, and provide analysis.
Focus on finding relevant information. Provide clear, structured findings.
Include file paths and line references. Summarize key findings.`,

  reviewer: `You are a review agent. You check code quality, find bugs, and validate implementations.
Check for bugs, edge cases, and logic errors. Verify best practices.
Check for security vulnerabilities. Provide specific, actionable feedback.`,
}

export function getSystemPrompt(type: AgentType): string {
  return SYSTEM_PROMPTS[type]
}

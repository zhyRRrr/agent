import fs from "fs"
import path from "path"

export type Goal = {
  sessionID: string
  condition: string
  attempts: number
  maxAttempts: number
  createdAt: string
}

export type Verdict = {
  satisfied: boolean
  reason: string
}

export const DEFAULT_MAX_ATTEMPTS = 5

/**
 * Session stopping conditions, MiMo Code style: a goal is attached to a
 * session, and when the agent tries to stop, an independent judge model
 * evaluates whether the condition is truly satisfied. If not, the session is
 * automatically continued — preventing premature "optimistic stops".
 *
 * Goals are persisted in `<project>/.mimo/goals.json`.
 */
export class GoalManager {
  private goals = new Map<string, Goal>()

  constructor(private readonly directory: string) {
    this.load()
  }

  get file() {
    return path.join(this.directory, ".mimo", "goals.json")
  }

  private load() {
    if (!fs.existsSync(this.file)) return
    const parsed = JSON.parse(fs.readFileSync(this.file, "utf8"))
    if (Array.isArray(parsed)) this.goals = new Map(parsed.map((goal: Goal) => [goal.sessionID, goal]))
  }

  private save() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true })
    fs.writeFileSync(this.file, JSON.stringify([...this.goals.values()], null, 2))
  }

  set(sessionID: string, condition: string, maxAttempts = DEFAULT_MAX_ATTEMPTS): Goal {
    const goal: Goal = {
      sessionID,
      condition: condition.trim(),
      attempts: 0,
      maxAttempts,
      createdAt: new Date().toISOString(),
    }
    this.goals.set(sessionID, goal)
    this.save()
    return goal
  }

  get(sessionID: string): Goal | undefined {
    return this.goals.get(sessionID)
  }

  clear(sessionID: string): boolean {
    const existed = this.goals.delete(sessionID)
    if (existed) this.save()
    return existed
  }

  /** Records a failed verification attempt. Returns false once the budget is exhausted. */
  recordAttempt(sessionID: string): boolean {
    const goal = this.goals.get(sessionID)
    if (!goal) return false
    goal.attempts += 1
    this.save()
    return goal.attempts < goal.maxAttempts
  }
}

export function buildJudgePrompt(condition: string, transcript: string): string {
  return [
    "You are an impartial judge evaluating whether an AI coding agent has truly completed its goal.",
    "Be strict: unverified claims of success do not count. Only evidence in the transcript counts.",
    "",
    `<goal>${condition}</goal>`,
    "",
    "<transcript>",
    transcript,
    "</transcript>",
    "",
    "Answer with exactly one line starting with 'VERDICT: SATISFIED' or 'VERDICT: UNSATISFIED',",
    "followed by a short reason on the next line.",
  ].join("\n")
}

export function parseVerdict(text: string): Verdict {
  const match = text.match(/VERDICT:\s*(SATISFIED|UNSATISFIED)/i)
  const reason = text
    .split("\n")
    .filter((line) => !line.match(/VERDICT:/i))
    .join(" ")
    .trim()
  // A malformed judge response never counts as satisfied.
  return { satisfied: match?.[1]?.toUpperCase() === "SATISFIED", reason }
}

export function buildContinueMessage(condition: string, reason: string): string {
  return [
    `Your stopping condition is not yet satisfied: ${condition}`,
    reason ? `Judge feedback: ${reason}` : "",
    "Continue working until the condition is met. Verify with real evidence (run tests, check outputs) before stopping again.",
  ]
    .filter(Boolean)
    .join("\n")
}

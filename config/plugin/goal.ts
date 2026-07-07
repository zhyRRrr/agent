import { type Hooks, type Plugin, tool } from "@opencode-ai/plugin"
import { GoalManager, buildContinueMessage, buildJudgePrompt, parseVerdict } from "../../src/goal.ts"

type TranscriptMessage = {
  info: { role: string }
  parts: Array<{ type: string; text?: string }>
}

/** Minimal client surface the goal plugin needs, kept narrow for testability. */
export type GoalClient = {
  session: {
    messages(options: { path: { id: string } }): Promise<{ data?: TranscriptMessage[] }>
    create(options?: { body?: { title?: string } }): Promise<{ data?: { id: string } }>
    prompt(options: {
      path: { id: string }
      body: { parts: Array<{ type: "text"; text: string }>; system?: string }
    }): Promise<{ data?: { parts?: Array<{ type: string; text?: string }> } }>
    promptAsync(options: {
      path: { id: string }
      body: { parts: Array<{ type: "text"; text: string }> }
    }): Promise<unknown>
  }
}

const TRANSCRIPT_LIMIT = 40

export function renderTranscript(messages: TranscriptMessage[]): string {
  return messages
    .flatMap((message) =>
      message.parts
        .filter((part) => part.type === "text" && part.text)
        .map((part) => `${message.info.role}: ${part.text}`),
    )
    .slice(-TRANSCRIPT_LIMIT)
    .join("\n")
}

export function createGoalHooks(manager: GoalManager, client: GoalClient): Hooks {
  const judgeSessions = new Set<string>()

  async function judge(sessionID: string) {
    const goal = manager.get(sessionID)
    if (!goal) return
    const messages = await client.session.messages({ path: { id: sessionID } })
    const transcript = renderTranscript(messages.data ?? [])
    const judgeSession = await client.session.create({ body: { title: `judge:${sessionID}` } })
    if (!judgeSession.data) return
    judgeSessions.add(judgeSession.data.id)
    const response = await client.session.prompt({
      path: { id: judgeSession.data.id },
      body: { parts: [{ type: "text", text: buildJudgePrompt(goal.condition, transcript) }] },
    })
    const verdictText = (response.data?.parts ?? [])
      .filter((part) => part.type === "text" && part.text)
      .map((part) => part.text)
      .join("\n")
    const verdict = parseVerdict(verdictText)
    if (verdict.satisfied) {
      manager.clear(sessionID)
      return
    }
    if (!manager.recordAttempt(sessionID)) {
      manager.clear(sessionID)
      return
    }
    await client.session.promptAsync({
      path: { id: sessionID },
      body: { parts: [{ type: "text", text: buildContinueMessage(goal.condition, verdict.reason) }] },
    })
  }

  return {
    event: async (input) => {
      const event = input.event as { type: string; properties?: { sessionID?: string } }
      if (event.type !== "session.idle") return
      const sessionID = event.properties?.sessionID
      if (!sessionID || judgeSessions.has(sessionID)) return
      await judge(sessionID)
    },
    tool: {
      goal: tool({
        description:
          "Manage the stopping condition (goal) for the current session. When set, an independent judge verifies the goal is truly satisfied every time the session goes idle, and automatically continues the session if it is not. Actions: set, status, clear.",
        args: {
          action: tool.schema.enum(["set", "status", "clear"]),
          condition: tool.schema.string().optional().describe("The stopping condition, required for set"),
          maxAttempts: tool.schema.number().int().positive().optional().describe("Max auto-continue attempts"),
        },
        async execute(args, ctx) {
          if (args.action === "set") {
            if (!args.condition) return "Error: condition is required for set"
            const goal = manager.set(ctx.sessionID, args.condition, args.maxAttempts)
            return `Goal set: "${goal.condition}" (max ${goal.maxAttempts} auto-continues)`
          }
          if (args.action === "status") {
            const goal = manager.get(ctx.sessionID)
            if (!goal) return "No goal set for this session."
            return `Goal: "${goal.condition}" — ${goal.attempts}/${goal.maxAttempts} attempts used`
          }
          return manager.clear(ctx.sessionID) ? "Goal cleared." : "No goal set for this session."
        },
      }),
    },
  }
}

export const GoalPlugin: Plugin = async (input) =>
  createGoalHooks(new GoalManager(input.directory), input.client as unknown as GoalClient)

import { describe, expect, test } from "bun:test"
import fs from "fs"
import os from "os"
import path from "path"
import type { Event } from "@opencode-ai/sdk"
import type { ToolContext } from "@opencode-ai/plugin"
import { GoalManager } from "../src/goal.ts"
import { createGoalHooks, renderTranscript, type GoalClient } from "../config/plugin/goal.ts"

function tmpdir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "mimo-goalplugin-"))
}

function fakeClient(verdict: string) {
  const continued: string[] = []
  const client: GoalClient = {
    session: {
      async messages() {
        return {
          data: [
            { info: { role: "user" }, parts: [{ type: "text", text: "fix the bug" }] },
            { info: { role: "assistant" }, parts: [{ type: "text", text: "done, tests pass" }] },
          ],
        }
      },
      async create() {
        return { data: { id: "ses_judge" } }
      },
      async prompt() {
        return { data: { parts: [{ type: "text", text: verdict }] } }
      },
      async promptAsync(options) {
        continued.push(options.body.parts[0].text)
        return {}
      },
    },
  }
  return { client, continued }
}

function idleEvent(sessionID: string) {
  return { event: { type: "session.idle", properties: { sessionID } } as Event }
}

describe("goal plugin", () => {
  test("goal tool set/status/clear", async () => {
    const manager = new GoalManager(tmpdir())
    const hooks = createGoalHooks(manager, fakeClient("").client)
    const goal = hooks.tool!.goal
    const ctx = { sessionID: "ses_1" } as ToolContext
    expect(String(await goal.execute({ action: "set" }, ctx))).toContain("Error")
    expect(String(await goal.execute({ action: "set", condition: "tests pass" }, ctx))).toContain("Goal set")
    expect(String(await goal.execute({ action: "status" }, ctx))).toContain("tests pass")
    expect(String(await goal.execute({ action: "clear" }, ctx))).toBe("Goal cleared.")
    expect(String(await goal.execute({ action: "status" }, ctx))).toContain("No goal")
  })

  test("idle with satisfied verdict clears the goal", async () => {
    const manager = new GoalManager(tmpdir())
    manager.set("ses_1", "tests pass")
    const { client, continued } = fakeClient("VERDICT: SATISFIED\nTests verified in transcript")
    const hooks = createGoalHooks(manager, client)
    await hooks.event!(idleEvent("ses_1"))
    expect(manager.get("ses_1")).toBeUndefined()
    expect(continued).toHaveLength(0)
  })

  test("idle with unsatisfied verdict auto-continues the session", async () => {
    const manager = new GoalManager(tmpdir())
    manager.set("ses_1", "tests pass")
    const { client, continued } = fakeClient("VERDICT: UNSATISFIED\nNo test run shown")
    const hooks = createGoalHooks(manager, client)
    await hooks.event!(idleEvent("ses_1"))
    expect(manager.get("ses_1")?.attempts).toBe(1)
    expect(continued).toHaveLength(1)
    expect(continued[0]).toContain("tests pass")
    expect(continued[0]).toContain("No test run shown")
  })

  test("goal is dropped once the attempt budget is exhausted", async () => {
    const manager = new GoalManager(tmpdir())
    manager.set("ses_1", "tests pass", 1)
    const { client, continued } = fakeClient("VERDICT: UNSATISFIED\nstill failing")
    const hooks = createGoalHooks(manager, client)
    await hooks.event!(idleEvent("ses_1"))
    expect(manager.get("ses_1")).toBeUndefined()
    expect(continued).toHaveLength(0)
  })

  test("ignores idle events for sessions without goals and for judge sessions", async () => {
    const manager = new GoalManager(tmpdir())
    const { client, continued } = fakeClient("VERDICT: UNSATISFIED\nx")
    const hooks = createGoalHooks(manager, client)
    await hooks.event!(idleEvent("ses_unknown"))
    expect(continued).toHaveLength(0)
  })

  test("renderTranscript flattens text parts with roles", () => {
    const transcript = renderTranscript([
      { info: { role: "user" }, parts: [{ type: "text", text: "hello" }, { type: "tool" }] },
      { info: { role: "assistant" }, parts: [{ type: "text", text: "hi" }] },
    ])
    expect(transcript).toBe("user: hello\nassistant: hi")
  })
})

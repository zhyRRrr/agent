import { describe, expect, test } from "bun:test"
import fs from "fs"
import os from "os"
import path from "path"
import {
  GoalManager,
  buildJudgePrompt,
  buildContinueMessage,
  parseVerdict,
  DEFAULT_MAX_ATTEMPTS,
} from "../src/goal.ts"

function tmpdir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "mimo-goal-"))
}

describe("GoalManager", () => {
  test("set, get, clear", () => {
    const manager = new GoalManager(tmpdir())
    const goal = manager.set("ses_1", "all tests pass")
    expect(goal.maxAttempts).toBe(DEFAULT_MAX_ATTEMPTS)
    expect(manager.get("ses_1")?.condition).toBe("all tests pass")
    expect(manager.clear("ses_1")).toBe(true)
    expect(manager.clear("ses_1")).toBe(false)
    expect(manager.get("ses_1")).toBeUndefined()
  })

  test("persists across instances", () => {
    const dir = tmpdir()
    new GoalManager(dir).set("ses_2", "lint passes", 3)
    const reloaded = new GoalManager(dir)
    expect(reloaded.get("ses_2")?.maxAttempts).toBe(3)
  })

  test("recordAttempt enforces budget", () => {
    const manager = new GoalManager(tmpdir())
    manager.set("ses_3", "done", 2)
    expect(manager.recordAttempt("ses_3")).toBe(true)
    expect(manager.recordAttempt("ses_3")).toBe(false)
    expect(manager.recordAttempt("missing")).toBe(false)
  })
})

describe("judge", () => {
  test("buildJudgePrompt embeds goal and transcript", () => {
    const prompt = buildJudgePrompt("tests green", "ran bun test: 9 pass")
    expect(prompt).toContain("<goal>tests green</goal>")
    expect(prompt).toContain("ran bun test: 9 pass")
    expect(prompt).toContain("VERDICT: SATISFIED")
  })

  test("parseVerdict handles satisfied, unsatisfied, malformed", () => {
    expect(parseVerdict("VERDICT: SATISFIED\nAll tests pass").satisfied).toBe(true)
    expect(parseVerdict("verdict: satisfied").satisfied).toBe(true)
    const negative = parseVerdict("VERDICT: UNSATISFIED\nNo test run in transcript")
    expect(negative.satisfied).toBe(false)
    expect(negative.reason).toContain("No test run")
    expect(parseVerdict("I think it looks done").satisfied).toBe(false)
  })

  test("buildContinueMessage includes condition and reason", () => {
    const message = buildContinueMessage("CI green", "no CI run found")
    expect(message).toContain("CI green")
    expect(message).toContain("no CI run found")
    expect(buildContinueMessage("CI green", "")).not.toContain("Judge feedback")
  })
})

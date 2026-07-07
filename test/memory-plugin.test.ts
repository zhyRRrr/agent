import { describe, expect, test } from "bun:test"
import fs from "fs"
import os from "os"
import path from "path"
import { MemoryStore } from "../src/memory.ts"
import { createMemoryHooks } from "../config/plugin/memory.ts"
import type { ToolContext } from "@opencode-ai/plugin"

const ctx = {} as ToolContext

function makeHooks() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mimo-plugin-"))
  const store = new MemoryStore(dir)
  return { store, hooks: createMemoryHooks(store) }
}

describe("memory plugin", () => {
  test("injects memory into the system prompt", async () => {
    const { store, hooks } = makeHooks()
    const output = { system: ["base prompt"] }
    await hooks["experimental.chat.system.transform"]!({} as never, output)
    expect(output.system).toHaveLength(1)

    store.add("convention", "Always run bun test")
    await hooks["experimental.chat.system.transform"]!({} as never, output)
    expect(output.system).toHaveLength(2)
    expect(output.system[1]).toContain("Always run bun test")
  })

  test("memory tool add/list/update/remove round trip", async () => {
    const { store, hooks } = makeHooks()
    const memory = hooks.tool!.memory
    const added = await memory.execute({ action: "add", category: "gotcha", content: "CI needs bun 1.3" }, ctx)
    expect(String(added)).toContain("Recorded memory")
    const id = store.list()[0].id

    expect(String(await memory.execute({ action: "list" }, ctx))).toContain("CI needs bun 1.3")
    expect(String(await memory.execute({ action: "update", id, content: "CI needs bun >=1.3" }, ctx))).toContain(
      "Updated",
    )
    expect(store.list()[0].content).toBe("CI needs bun >=1.3")
    expect(String(await memory.execute({ action: "remove", id }, ctx))).toContain("Removed")
    expect(store.list()).toHaveLength(0)
  })

  test("memory tool validates arguments", async () => {
    const { hooks } = makeHooks()
    const memory = hooks.tool!.memory
    expect(String(await memory.execute({ action: "add" }, ctx))).toContain("Error")
    expect(String(await memory.execute({ action: "update" }, ctx))).toContain("Error")
    expect(String(await memory.execute({ action: "remove" }, ctx))).toContain("Error")
    expect(String(await memory.execute({ action: "remove", id: "nope" }, ctx))).toContain("Error")
  })
})

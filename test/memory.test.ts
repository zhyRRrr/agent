import { describe, expect, test } from "bun:test"
import fs from "fs"
import os from "os"
import path from "path"
import { MemoryStore, isMemoryCategory } from "../src/memory.ts"

function tmpdir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "mimo-memory-"))
}

describe("MemoryStore", () => {
  test("add and list entries", () => {
    const store = new MemoryStore(tmpdir())
    const entry = store.add("convention", "Use bun test for all tests")
    expect(entry.id).toBeTruthy()
    expect(store.list()).toHaveLength(1)
    expect(store.list("convention")).toHaveLength(1)
    expect(store.list("gotcha")).toHaveLength(0)
  })

  test("unknown category falls back to general", () => {
    const store = new MemoryStore(tmpdir())
    expect(store.add("bogus", "something").category).toBe("general")
  })

  test("persists across instances", () => {
    const dir = tmpdir()
    new MemoryStore(dir).add("decision", "Chose SQLite for storage")
    const reloaded = new MemoryStore(dir)
    expect(reloaded.list()).toHaveLength(1)
    expect(reloaded.list()[0].content).toBe("Chose SQLite for storage")
  })

  test("update and remove", () => {
    const dir = tmpdir()
    const store = new MemoryStore(dir)
    const entry = store.add("todo", "old")
    expect(store.update(entry.id, "new")?.content).toBe("new")
    expect(store.update("missing", "x")).toBeUndefined()
    expect(store.remove(entry.id)).toBe(true)
    expect(store.remove(entry.id)).toBe(false)
    expect(new MemoryStore(dir).list()).toHaveLength(0)
  })

  test("render produces markdown grouped by category", () => {
    const store = new MemoryStore(tmpdir())
    expect(store.render()).toBe("")
    store.add("architecture", "Monorepo with bun workspaces")
    store.add("gotcha", "Tests cannot run from repo root")
    const rendered = store.render()
    expect(rendered).toContain("## Project Memory")
    expect(rendered).toContain("### architecture")
    expect(rendered).toContain("### gotcha")
    expect(rendered).toContain("Monorepo with bun workspaces")
  })

  test("isMemoryCategory", () => {
    expect(isMemoryCategory("gotcha")).toBe(true)
    expect(isMemoryCategory("nope")).toBe(false)
  })
})

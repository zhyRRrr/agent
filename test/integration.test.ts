import { afterAll, describe, expect, test } from "bun:test"
import { spawn, type ChildProcess } from "child_process"
import fs from "fs"
import os from "os"
import path from "path"
import { buildLaunchEnv, configDir, opencodeBin } from "../src/launcher.ts"

const PORT = 14180
let server: ChildProcess
let project: string

async function get(pathname: string) {
  const response = await fetch(`http://localhost:${PORT}${pathname}`)
  return response.json()
}

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      await fetch(`http://localhost:${PORT}/doc`)
      return
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500))
    }
  }
  throw new Error("opencode server did not start")
}

let booted: Promise<void> | undefined

function boot() {
  booted ??= (async () => {
    project = fs.mkdtempSync(path.join(os.tmpdir(), "mimo-integration-"))
    server = spawn(opencodeBin(), ["serve", "--port", String(PORT)], {
      env: buildLaunchEnv(configDir()) as NodeJS.ProcessEnv,
      cwd: project,
      stdio: "ignore",
    })
    await waitForServer()
  })()
  return booted
}

describe("integration: opencode boots with the mimo distribution", () => {

  afterAll(() => {
    server?.kill()
  })

  test("memory and goal tools are registered exactly once", async () => {
    await boot()
    const ids = (await get(`/experimental/tool/ids?directory=${encodeURIComponent(project)}`)) as string[]
    expect(ids.filter((id) => id === "memory")).toHaveLength(1)
    expect(ids.filter((id) => id === "goal")).toHaveLength(1)
  }, 60000)

  test("custom agents are available", async () => {
    await boot()
    const agents = (await get(`/agent?directory=${encodeURIComponent(project)}`)) as Array<{ name: string }>
    const names = agents.map((agent) => agent.name)
    expect(names).toContain("compose")
    expect(names).toContain("reviewer")
    expect(names).toContain("tester")
  }, 60000)
})

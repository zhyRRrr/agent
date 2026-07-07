import { describe, expect, test } from "bun:test"
import fs from "fs"
import path from "path"
import { buildLaunchEnv, configDir, opencodeBin, packageRoot } from "../src/launcher.ts"

describe("launcher", () => {
  test("packageRoot points at the repo root", () => {
    expect(fs.existsSync(path.join(packageRoot(), "package.json"))).toBe(true)
  })

  test("configDir resolves the bundled config", () => {
    const dir = configDir()
    expect(fs.existsSync(path.join(dir, "opencode.json"))).toBe(true)
    expect(fs.existsSync(path.join(dir, "plugin", "memory.ts"))).toBe(true)
    expect(fs.existsSync(path.join(dir, "plugin", "goal.ts"))).toBe(true)
  })

  test("configDir throws for directories without config", () => {
    expect(() => configDir("/nonexistent")).toThrow("mimo config not found")
  })

  test("buildLaunchEnv sets OPENCODE_CONFIG_DIR without mutating the base", () => {
    const base = { PATH: "/usr/bin" }
    const env = buildLaunchEnv("/tmp/mimo-config", base)
    expect(env.OPENCODE_CONFIG_DIR).toBe("/tmp/mimo-config")
    expect(env.PATH).toBe("/usr/bin")
    expect(base).toEqual({ PATH: "/usr/bin" })
  })

  test("opencodeBin prefers the locally installed binary", () => {
    const bin = opencodeBin()
    expect(bin.endsWith("opencode")).toBe(true)
  })
})

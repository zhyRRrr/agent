#!/usr/bin/env bun
import { spawnSync } from "child_process"
import { buildLaunchEnv, configDir, opencodeBin } from "../src/launcher.ts"

const result = spawnSync(opencodeBin(), process.argv.slice(2), {
  stdio: "inherit",
  env: buildLaunchEnv(configDir()),
})
process.exit(result.status ?? 1)

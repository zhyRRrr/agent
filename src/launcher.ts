import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"

/** Root of the mimo-agent package (the directory containing config/). */
export function packageRoot(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
}

export function configDir(root = packageRoot()): string {
  const dir = path.join(root, "config")
  if (!fs.existsSync(path.join(dir, "opencode.json"))) throw new Error(`mimo config not found at ${dir}`)
  return dir
}

/**
 * Build the environment for launching opencode with the mimo distribution:
 * OPENCODE_CONFIG_DIR points at our config directory, which opencode treats
 * like a `.opencode` directory (auto-discovering plugins, agents, commands,
 * and skills).
 */
export function buildLaunchEnv(
  dir: string,
  base: Record<string, string | undefined> = process.env,
): Record<string, string | undefined> {
  return { ...base, OPENCODE_CONFIG_DIR: dir }
}

export function opencodeBin(root = packageRoot()): string {
  const local = path.join(root, "node_modules", ".bin", "opencode")
  return fs.existsSync(local) ? local : "opencode"
}

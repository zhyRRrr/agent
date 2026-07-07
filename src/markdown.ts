export type Frontmatter = {
  data: Record<string, string>
  body: string
}

/**
 * Minimal YAML frontmatter parser for agent/command/skill markdown files.
 * Supports flat `key: value` pairs, which is all our definitions use.
 */
export function parseFrontmatter(source: string): Frontmatter {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  if (!match) return { data: {}, body: source }
  const data: Record<string, string> = {}
  for (const line of match[1].split(/\r?\n/)) {
    const separator = line.indexOf(":")
    if (separator === -1) continue
    const key = line.slice(0, separator).trim()
    if (!key || key.startsWith("#")) continue
    data[key] = stripQuotes(line.slice(separator + 1).trim())
  }
  return { data, body: match[2].trim() }
}

function stripQuotes(value: string) {
  if (value.length >= 2 && ((value[0] === '"' && value.endsWith('"')) || (value[0] === "'" && value.endsWith("'"))))
    return value.slice(1, -1)
  return value
}

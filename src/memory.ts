import fs from "fs"
import path from "path"

export type MemoryEntry = {
  id: string
  category: string
  content: string
  createdAt: string
  updatedAt: string
}

const CATEGORIES = ["architecture", "convention", "decision", "gotcha", "todo", "general"] as const
export type MemoryCategory = (typeof CATEGORIES)[number]

export function isMemoryCategory(value: string): value is MemoryCategory {
  return (CATEGORIES as readonly string[]).includes(value)
}

/**
 * Persistent project memory, stored in `<project>/.mimo/memory.json`.
 * Keeps a durable understanding of the project across sessions, similar to
 * MiMo Code's memory system.
 */
export class MemoryStore {
  private entries: MemoryEntry[] = []

  constructor(private readonly directory: string) {
    this.load()
  }

  get file() {
    return path.join(this.directory, ".mimo", "memory.json")
  }

  private load() {
    if (!fs.existsSync(this.file)) return
    const parsed = JSON.parse(fs.readFileSync(this.file, "utf8"))
    if (Array.isArray(parsed)) this.entries = parsed
  }

  private save() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true })
    fs.writeFileSync(this.file, JSON.stringify(this.entries, null, 2))
  }

  add(category: string, content: string): MemoryEntry {
    const now = new Date().toISOString()
    const entry: MemoryEntry = {
      id: Math.random().toString(36).slice(2, 10),
      category: isMemoryCategory(category) ? category : "general",
      content: content.trim(),
      createdAt: now,
      updatedAt: now,
    }
    this.entries.push(entry)
    this.save()
    return entry
  }

  list(category?: string): MemoryEntry[] {
    if (!category) return [...this.entries]
    return this.entries.filter((entry) => entry.category === category)
  }

  update(id: string, content: string): MemoryEntry | undefined {
    const entry = this.entries.find((item) => item.id === id)
    if (!entry) return undefined
    entry.content = content.trim()
    entry.updatedAt = new Date().toISOString()
    this.save()
    return entry
  }

  remove(id: string): boolean {
    const before = this.entries.length
    this.entries = this.entries.filter((entry) => entry.id !== id)
    if (this.entries.length === before) return false
    this.save()
    return true
  }

  /** Render memory as a markdown block for system prompt injection. */
  render(): string {
    if (this.entries.length === 0) return ""
    const grouped = new Map<string, MemoryEntry[]>()
    for (const entry of this.entries) {
      const list = grouped.get(entry.category) ?? []
      list.push(entry)
      grouped.set(entry.category, list)
    }
    const sections = [...grouped.entries()].map(
      ([category, entries]) =>
        `### ${category}\n` + entries.map((entry) => `- [${entry.id}] ${entry.content}`).join("\n"),
    )
    return ["## Project Memory", "Durable knowledge recorded in previous sessions:", ...sections].join("\n\n")
  }
}

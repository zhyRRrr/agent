import { type Hooks, type Plugin, tool } from "@opencode-ai/plugin"
import { MemoryStore } from "../../src/memory.ts"

/**
 * Builds the plugin hooks for a given store. Exported separately so the
 * behavior can be unit tested without booting an opencode server.
 */
export function createMemoryHooks(store: MemoryStore): Hooks {
  return {
    "experimental.chat.system.transform": async (_input, output) => {
      const rendered = store.render()
      if (rendered) output.system.push(rendered)
    },
    tool: {
      memory: tool({
        description:
          "Manage persistent project memory that survives across sessions. Record architecture notes, conventions, decisions, and gotchas so future sessions start with context. Actions: add, list, update, remove.",
        args: {
          action: tool.schema.enum(["add", "list", "update", "remove"]),
          category: tool.schema
            .enum(["architecture", "convention", "decision", "gotcha", "todo", "general"])
            .optional()
            .describe("Category of the memory entry"),
          content: tool.schema.string().optional().describe("Entry content for add/update"),
          id: tool.schema.string().optional().describe("Entry id for update/remove"),
        },
        async execute(args) {
          if (args.action === "add") {
            if (!args.content) return "Error: content is required for add"
            const entry = store.add(args.category ?? "general", args.content)
            return `Recorded memory [${entry.id}] (${entry.category}): ${entry.content}`
          }
          if (args.action === "list") {
            const entries = store.list(args.category)
            if (entries.length === 0) return "No memory entries."
            return entries.map((entry) => `[${entry.id}] (${entry.category}) ${entry.content}`).join("\n")
          }
          if (args.action === "update") {
            if (!args.id || !args.content) return "Error: id and content are required for update"
            const entry = store.update(args.id, args.content)
            return entry ? `Updated memory [${entry.id}]` : `Error: no entry with id ${args.id}`
          }
          if (!args.id) return "Error: id is required for remove"
          return store.remove(args.id) ? `Removed memory [${args.id}]` : `Error: no entry with id ${args.id}`
        },
      }),
    },
  }
}

export const MemoryPlugin: Plugin = async (input) => createMemoryHooks(new MemoryStore(input.directory))

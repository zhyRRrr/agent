import { describe, expect, test } from "bun:test"
import fs from "fs"
import path from "path"
import { parseFrontmatter } from "../src/markdown.ts"

const CONFIG = path.join(import.meta.dir, "..", "config")

function read(...segments: string[]) {
  return fs.readFileSync(path.join(CONFIG, ...segments), "utf8")
}

describe("parseFrontmatter", () => {
  test("parses flat key-value frontmatter", () => {
    const parsed = parseFrontmatter('---\ndescription: "hello"\nmode: primary\n---\n\nBody text')
    expect(parsed.data.description).toBe("hello")
    expect(parsed.data.mode).toBe("primary")
    expect(parsed.body).toBe("Body text")
  })

  test("returns raw body when no frontmatter", () => {
    const parsed = parseFrontmatter("just text")
    expect(parsed.data).toEqual({})
    expect(parsed.body).toBe("just text")
  })
})

describe("agent definitions", () => {
  const agents = fs.readdirSync(path.join(CONFIG, "agent"))

  test("all agents have description, valid mode, and a prompt body", () => {
    expect(agents.length).toBeGreaterThanOrEqual(3)
    for (const file of agents) {
      const parsed = parseFrontmatter(read("agent", file))
      expect(parsed.data.description).toBeTruthy()
      expect(["primary", "subagent", "all"]).toContain(parsed.data.mode)
      expect(parsed.body.length).toBeGreaterThan(50)
    }
  })

  test("compose is a primary agent, reviewer and tester are subagents", () => {
    expect(parseFrontmatter(read("agent", "compose.md")).data.mode).toBe("primary")
    expect(parseFrontmatter(read("agent", "reviewer.md")).data.mode).toBe("subagent")
    expect(parseFrontmatter(read("agent", "tester.md")).data.mode).toBe("subagent")
  })
})

describe("command definitions", () => {
  test("commands have descriptions and use $ARGUMENTS", () => {
    for (const file of fs.readdirSync(path.join(CONFIG, "command"))) {
      const parsed = parseFrontmatter(read("command", file))
      expect(parsed.data.description).toBeTruthy()
      expect(parsed.body).toContain("$ARGUMENTS")
    }
  })
})

describe("skill definitions", () => {
  test("skills have matching names and descriptions", () => {
    const skills = fs.readdirSync(path.join(CONFIG, "skill"))
    expect(skills.length).toBeGreaterThanOrEqual(3)
    for (const dir of skills) {
      const parsed = parseFrontmatter(read("skill", dir, "SKILL.md"))
      expect(parsed.data.name).toBe(dir)
      expect(parsed.data.description).toBeTruthy()
      expect(parsed.body.length).toBeGreaterThan(50)
    }
  })
})

describe("opencode.json", () => {
  test("is valid json with a schema reference", () => {
    const config = JSON.parse(read("opencode.json"))
    expect(config.$schema).toBe("https://opencode.ai/config.json")
  })
})

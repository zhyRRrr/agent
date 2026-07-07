# mimo-agent

A MiMo Code-style AI coding agent built on top of [OpenCode](https://opencode.ai). It packages OpenCode with a distribution config that adds the features that make MiMo Code good at long-horizon autonomous work:

- **Persistent project memory** — a `memory` tool plus automatic system-prompt injection keeps durable knowledge (architecture, conventions, decisions, gotchas) in `.mimo/memory.json` across sessions.
- **Goal-driven stopping conditions** — a `goal` tool sets a stopping condition for the session. Whenever the session goes idle, an independent judge session evaluates the transcript; if the goal is not truly satisfied, the session is automatically continued (with a bounded attempt budget). No more premature "optimistic stops".
- **Compose workflow** — a `compose` primary agent that works feature-by-feature: spec → plan → implement → test immediately → review → record memory.
- **Specialized subagents** — `reviewer` (read-only critical code review) and `tester` (runs tests and reports real evidence).
- **Skills** — `tdd`, `verify`, and `code-review` skills encode disciplined workflows the agent can load on demand.
- **Commands** — `/goal <condition>` and `/memory [category]`.

## Install & run

```sh
bun install
bun run bin/mimo.ts          # launches the opencode TUI with the mimo distribution
bun run bin/mimo.ts run "fix the failing tests"
```

`mimo` is a thin launcher: it sets `OPENCODE_CONFIG_DIR` to the bundled [`config/`](config) directory and executes `opencode`, so all normal OpenCode commands, providers, and authentication work unchanged.

## Layout

```
bin/mimo.ts        CLI launcher
config/            OpenCode distribution config
  agent/           compose, reviewer, tester agent definitions
  command/         /goal and /memory commands
  plugin/          plugin entrypoints (single-export wrappers)
  skill/           tdd, verify, code-review skills
src/               core logic (memory store, goal manager, plugin hooks, launcher)
test/              bun test suite, including an integration test that boots a real opencode server
```

## Development

```sh
bun test             # unit + integration tests
bun run typecheck    # tsc --noEmit
```

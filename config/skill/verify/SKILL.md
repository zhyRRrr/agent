---
name: verify
description: Use before claiming a task is complete. Verifies completion with real evidence - tests, lint, typecheck, and manual reproduction.
---

# Completion Verification

Before declaring any task done:

1. Run the project's test suite and quote the summary line of the output.
2. Run lint and typecheck commands if the project has them.
3. For bug fixes, re-run the original reproduction and show it no longer fails.
4. Check `git diff` for accidental changes, leftover debug code, or unrelated edits.
5. If a `goal` is set for this session, confirm each part of the condition is met with evidence.

If any step fails, the task is not complete: fix it and re-verify.

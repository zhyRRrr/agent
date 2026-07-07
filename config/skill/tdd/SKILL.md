---
name: tdd
description: Use when implementing a new feature or fixing a bug. Test-driven loop - write a failing test first, implement until it passes, then refactor.
---

# Test-Driven Development

1. Write a failing test that captures the desired behavior. Run it and confirm it fails for the right reason.
2. Write the minimal implementation to make the test pass.
3. Run the full test suite; fix regressions immediately.
4. Refactor with tests green; re-run after every refactor.
5. Only then move to the next feature.

Never mark a feature complete without a passing test run in this session. Never weaken a test to make it pass.

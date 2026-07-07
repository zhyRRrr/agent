---
name: code-review
description: Use when reviewing a diff or pull request. Structured review pass covering correctness, tests, conventions, and security.
---

# Code Review

Review in this order, reporting findings as blocker / warning / nit:

1. **Correctness**: trace the changed logic; look for off-by-one errors, unhandled null/error paths, and race conditions.
2. **Tests**: does every behavior change have a test? Do tests assert real behavior rather than mirroring the implementation?
3. **Conventions**: compare against surrounding code and recorded project memory; flag style or structure deviations.
4. **Security**: injection, path traversal, secrets in code, unsafe deserialization.
5. **Scope**: flag unrelated changes that should be split out.

Delegate the actual test run to the @tester subagent when verification is needed.

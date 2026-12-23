---
name: tdd
description: Use for requested or locally required test-first development.
---

# Test-Driven Development

Use the confirmed contract and behavior through the public interface; resolve only open decisions. Write one focused behavioral test, observe it fail for the expected reason, implement the smallest change that passes, then refactor while green. Repeat for the next behavior. Preserve existing tests and avoid unnecessary mocks of the boundary being verified.

Use [tests](tests.md), [mocking](mocking.md), [interface design](interface-design.md), [deep modules](deep-modules.md) or [refactoring](refactoring.md) when the current decision needs those details. Normal testing does not require the test-first method.

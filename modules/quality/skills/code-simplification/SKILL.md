---
name: code-simplification
description: Use for requested or necessary clarity refactors that preserve observable behavior and scope.
---

# Code Simplification

Preserve inputs, outputs, side effects, errors, lifecycle and performance constraints. Follow local conventions, prefer clear code and remove unnecessary indirection only when it improves comprehension. Keep the diff within the agreed scope and preserve existing callers and required error handling. Verify relevant existing tests and configured checks; change expectations only for an authorized contract change.

Use [process.md](references/process.md) when an unfamiliar simplification needs a method and [language-guidance.md](references/language-guidance.md) for a relevant language idiom. Read only the section serving the decision.

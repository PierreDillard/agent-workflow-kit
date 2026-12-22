---
name: done-check
description: Use before step completion, task closure or commit to check complexity, readability, API, consistency and reuse.
---

# Closure check

Before finishing a step, closing a task or committing, compare observed results with
the acceptance criteria. A failed or unverified required check blocks completion.
Check each touched file.
State one short answer per dimension across the patch, naming any exceptions.

1. Complexity — remove unnecessary layers, wrappers and extra work.
2. Readability — can a new reader follow it in 30 seconds? Clarify names and conditions.
3. API — simplify callers and return types, remove superseded entry points.
4. Consistency — compare naming, placement and error handling with 2–3 nearby examples.
5. Extensibility — remove duplication and avoid coupling that blocks the next known use.

Fix and recheck any issue. For three or more failures refactor first. Close only when all
five pass. A commit needs explicit user authorization.

For standard or guided help, use the [method](references/method.md). Skip it in light.

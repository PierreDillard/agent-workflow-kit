---
name: done-check
description: Use for task closure or a changed verification verdict to compare current evidence, criteria and code quality.
---

# Closure check

Match each acceptance criterion to current evidence, using the project-workflow evidence contract when coverage or freshness needs resolving. A failed or unverified required check blocks completion, including an omitted or stale required check. Review the diff for complexity, readability, API, consistency and extensibility/reuse; inspect changed files and fix defects. Rerun affected checks after a fix.

Reuse valid evidence and the closure verdict while unchanged, including before an authorized commit. Record the outcome and exceptions in the task or response; a separate five-part report is useful only when requested or needed to resolve a defect. Closure or review never authorizes a commit.

In standard or guided help, use the [method](references/method.md) when the decision needs it. Skip it in light or when the evidence and verdict are settled.

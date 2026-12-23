---
name: project-handoff
description: Point to the task resume state. Use when a handoff helps future work or the user requests one.
---

# Project Handoff

Resolve the current branch with `branch-router`. Update the existing
`${TASKS_DIR}/handoff/<safe-branch>.md` (slashes become dashes) when a branch pointer helps resume or the user requests it.

If a task exists, update its resume section using `ants`, then reconcile its acceptance checks,
actual Validation, frontmatter and derived index using `write-task` status and evidence rules.
Record missing evidence. Apply installed before-handoff contributions in `{{KIT_DIR}}/PROJECT_RULES.md`.

With an active task, the handoff contains the date, link to its resume section and any relevant
branch context absent from that task. Without a task, keep the same compact resume state here.
Follow `doc-pattern` for the short branch note. Link relevant memory only when needed. Distinguish actual implementation evidence, independent
review at an exact SHA and commit state; each has its own proof. Redact secrets and personal data.

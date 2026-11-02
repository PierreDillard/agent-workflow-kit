---
name: ants
description: Structure implementation as small, atomic, traceable changes with one owner, one observable signal and an updated task record. Use when planning, implementing, reviewing or refactoring code, especially to avoid big patches, unrelated refactors, duplicated state or unclear ownership.
---

# ANTS

Every implementation change must be easy to understand, verify, review and reverse.

## Before changing code

For development task start or resume, complete the [branch-router](../branch-router/SKILL.md)
preflight before writing.

Start with the applicable project rules, the active task (or its resume section), and the
code owning the first observable signal. Load other sections when a decision or required
check needs them. Reuse the task's objective, scope, owner, risk and verification. State
only missing or changed decisions. Check for an existing test or probe before writing one.

Select the existing task or use the installed `write-task` to create a missing one before
editing. Only read-only work or a genuinely trivial isolated correction may omit a record.
State why.

## Atomic loop

1. Select one task and one unfinished step.
2. Make only the smallest change needed for that step.
3. Run the smallest check that proves the signal. Keep detailed test output in a local log
   when possible. Return the exit status, verdict, duration if reported, and relevant
   failure details, and the log path when one exists. Open more of the log on demand. Run broader checks once the change
   stabilizes, as required by the project.
4. Update the task Validation and status.
5. Continue with the next step only after the current one is green or explicitly blocked.
   When a step investigates an unknown, open [bounded investigation](references/bounded-investigation.md)
   to set its attempt budget, and again when an attempt brings no new information.

One task has one goal. One module has one responsibility. One behavior has one obvious owner.
Avoid unrelated refactors, duplicate state, hidden coupling and unclear cleanup.

## Resume and trace

Use one resume section in the active task. Update it in place with the last verified
signal, open limits and the next executable action. A handoff links to that section.
When there is no task file, use the handoff as the resume point.

Every meaningful modification must remain findable through its branch task, affected files,
validation evidence and proposed commit trace. The trace never authorizes a commit.

Before closure, use a quality gate only when Quality is installed, and confirm that the next likely change is easier,
not harder.

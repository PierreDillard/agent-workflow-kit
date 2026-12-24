---
name: write-task
description: Create or restructure ANTS task files at the resolved effort location with atomic steps, observable signals and an explicit trace. Use when asked to create, plan or restructure tasks for a feature, effort or branch; not for status-only updates.
---

# Write Task

Use `branch-router` to identify the target implementation branch when known. Resolve the task
location using [Task placement](<../../../{{KIT_DIR}}/PROJECT_RULES.md#task-placement>).

Create `README.md` as a derived navigation index before the first task. Read only the index and
the selected task, never every task body. The index and the task files follow the mandatory
`doc-pattern`: one routing row per task, every body in its own file, no content in the index.

## Conditional design input

Consume design gates selected by `project-workflow` before drafting. Only when Quality is installed and `soak-readiness` applies,
insert its compact output after Non-goals under `## Soak contract`, then carry its overflow proof
into at least one ANTS Signal and one acceptance criterion. Do not duplicate or reinterpret its
checklist. Omit the entire section when the gate does not apply.

## Conditional integration proof

When `project-workflow` selects an integration proof, make the first implementation step the smallest
real path exercising the uncertain boundary. Use the existing ANTS fields, with no mandatory
extra section for unrelated tasks:

```md
### E1 — Prove the minimal path
- Assumption: {what could invalidate the solution}
- Real slice: {input → necessary boundaries → observable result}

**Signal** : {verification method and expected result}
```

Make dependent steps conditional on this Signal. Keep deferred work in `Non-goals` and record
actual evidence and its limits in `Validation`, never a predicted success. Execution and expansion
follow [project-workflow](../project-workflow/SKILL.md#integration-proof-before-expansion).

## Task contract

File name and the full task file template: [templates.md](references/templates.md). Read it before
creating or restructuring a task file.

## Step progression

Observe and briefly report each step’s technical Signal before proceeding to the next step or
task. Proceed when the Signal is satisfied, without requiring the user to restate the change or
validate their understanding. Preserve tests, review and other required approvals.

For feature work, group ANTS steps around one independently verifiable user behavior. Identify
infrastructure prerequisites explicitly; do not split a coherent behavior into UI-only,
service-only and server-only tickets. Example: selecting a supported stream displays that exact
stream’s preview; stopping it releases its subscription. File count is not an architecture metric.
Preserve all applicable protocol, resource lifecycle and soak-readiness gates.

Each step owns one change and one signal. Split a task that needs more than four steps. A signal is
evidence, not a promise to add a test; use an existing proof when it verifies the behavior.

## Signal quality

Choose evidence that exercises the claimed invariant: a focused test for deterministic logic,
or real integration/runtime and observable output when the boundary requires it. Running the full
application is valid when necessary; grep/typecheck alone cannot prove integration behavior.

A mock of the uncertain boundary is not proof of that boundary. When an invariant depends on an
external service or runtime behavior, require a real check, automated or performed by the user.
Tests of pure deterministic logic remain valid for their own invariant.

## Status and evidence

Use the [shared evidence contract](../project-workflow/references/verification.md#evidence) in the existing Validation section.

Task frontmatter `status` is authoritative; README is a derived navigation index. On starting,
set frontmatter to `in-progress`, then reflect it in the index. Before completing implementation
or writing a handoff, reconcile acceptance checks and actual Validation, then frontmatter, then
the derived index. Use exact status values in new index rows; annotate legacy completion icons
as `implemented` or `reviewed`. Never leave a proven implementation `pending`.

`implemented` means all agreed steps and signals are complete, with actual validation recorded.
`reviewed` is unavailable without Quality; it requires `review-gate` approval for the exact source SHA, regardless of risk; a later
source change invalidates approval and returns status to `implemented`. `done-check` alone leaves
status `implemented`. A commit is separate evidence, not a status or proof of review.
Record the reason for `blocked`. Report missing files or contradictory evidence. Update status directly in the existing task and row.
Record a cancelled task's reason. Archive retired tasks through `doc-pattern`, preserving
their state and evidence behind the archive index.

The Trace is a proposed commit message, not authorization to commit. Keep it aligned with the work
actually performed.

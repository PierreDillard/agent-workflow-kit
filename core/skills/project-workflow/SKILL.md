---
name: project-workflow
description: Classify non-trivial project requests and route questions, audits, planning, bugs, implementation and merges through the skills explicitly installed in the project. Use when selecting a workflow for non-trivial work or resuming an existing task.
---

# Project Workflow

Use active client guidance and local policies. Read `{{KIT_DIR}}/PROJECT_RULES.md` once, apply
session-start rules immediately and refresh changed inputs. Use only installed modules and the active client's
local skills. Open references at their trigger. State route, owner, invariants and check
briefly, reusing confirmed decisions. Separate mixed intents and permissions.

For versioned changes use [branch-router](../branch-router/SKILL.md). On development start
or resume complete its preflight before creating or updating the task, status or code.
If HEAD is unavailable report it and leave SHA and target unresolved.

For questions, audits, reviews, planning, bugs, documentation initialisation, pull requests,
releases and merges, consult the matching [route](references/routes.md) before acting.
Questions and audits are read-only and need no task. For implementation use the stages below.

### Implementation stages

1. **Prepare.** With Tasks follow Task placement. Start at the applicable task or resume section,
   owning code and known probe. For an isolated edit with explicit scope, owner and checks,
   reuse them directly without rewriting the plan. With Quality, open [design gates](references/before-writing.md)
   before drafting or editing for growth, lifecycle, shared state, possible or uncertain
   runtime cost, performance claims, new or moved files, refactors, cross-layer constructs,
   JS/TS edits, failure propagation, API/type uncertainty, utility replacement or TDD.
2. **Before the first code edit.** With Quality use `validate-task` for behavior changes,
   ambiguity, multiple layers or an external contract within a single layer. Confirm the
   affected contract before editing. Always apply `next-change` then `reuse` with Quality.
   If a risk or dependency emerges, pause affected edits and reapply relevant gates,
   confirming any contract delta before continuing.
3. **After the patch.** If the task specifies all applicable checks, run them directly.
   When checks need selecting or reconciling, use [verification](references/verification.md)
   before running them. Apply the installed task-validation contributions. With Quality, read
   and apply `done-check` after technical checks pass. For handoff see [verification](references/verification.md#handoff).

## Missing capabilities and permissions

Check `{{KIT_DIR}}/kit.json` only for unclear ownership. Without Tasks, keep the short plan and verified evidence in the response.
Without Bugs, use the existing task or response for evidence. Honor independently required checks.
If an installed skill or a required check is unavailable, report the gap, use `workflow-doctor`
for suspected installation integrity, and suspend only the dependent action.

No route authorizes launching agents, creating/switching branches, committing, pushing, merging
or publishing. Preserve the user's scope and existing exact authorization.

## Integration proof before expansion

For an uncertain integration, prove the smallest real end-to-end slice first (first ANTS
step with Tasks). Keep lifecycle and cleanup guarantees. Record results and limits. A mock,
failure or missing proof blocks dependent expansion. Report the gap.

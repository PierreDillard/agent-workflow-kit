---
name: project-workflow
description: Use for non-trivial project requests or resuming work; route through installed skills, policy and checks.
---

# Project Workflow

Read `{{KIT_DIR}}/PROJECT_RULES.md` once. Reuse known local policy, task, decisions and evidence. Load only relevant contributions and refresh changed inputs. For versioned writes use [branch-router](../branch-router/SKILL.md) and complete development preflight before creating or updating the task, status or code. Reuse the preflight while branch and effort remain unchanged in this session. If HEAD is unavailable leave SHA and target unresolved.

For questions, audits, reviews, planning, bugs, documentation initialisation, pull requests, releases and merges, consult the matching [route](references/routes.md) before acting. Questions and audits remain read-only and need no task.

## Implementation

1. **Prepare.** Start at the existing task or resume point, owning code and known checks. For an isolated edit with explicit scope, reuse the owner, implementation and checks without rewriting the plan. {{when:implementation.design,implementation.gates|Open [design gates](references/before-writing.md) before drafting or editing only for applicable triggers: growth, lifecycle, runtime cost or performance claims, uncertain placement or ownership, unfamiliar cross-layer patterns, structural or clarity refactors, uncertain API/types, failure propagation, replacement, meaningful naming decisions or requested or locally required TDD.}} {{route:implementation.prepare|Use | and |.}}
2. **Before editing.** {{route:implementation.contract|Use | or |.}} Honor the confirmed contract. {{route:implementation.before-edit|Use | and |.}} Reuse known compatible code and tests. If an unresolved choice or new risk emerges, pause affected edits and confirm only the contract delta before continuing.
3. **Verify and close.** If the task specifies all applicable checks, run them directly. When checks need selecting or reconciling, use [verification](references/verification.md) before running them. Apply installed task-validation contributions once on current evidence. {{route:implementation.after-checks|Apply | and | after technical checks pass.}} Record criteria, actual command outcomes, scope, tested code state and next action in the existing task or response. A failed or unverified required check blocks closure, including a missing or stale check. For handoff see [verification](references/verification.md#handoff).

Check `{{KIT_DIR}}/kit.json` only for unclear ownership. Report missing skills or checks, investigate installation issues with `workflow-doctor` when needed, and suspend only dependent work. For an uncertain integration prove the smallest real end-to-end slice first, with lifecycle/cleanup and limits; mocks alone cannot prove the boundary.

No route authorizes agent launches, branch creation/switches, commits, pushes, merges or publication. Preserve explicit scope and permissions.

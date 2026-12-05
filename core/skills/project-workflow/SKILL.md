---
name: project-workflow
description: Classify non-trivial project requests and route questions, audits, planning, bugs, implementation and merges through the skills explicitly installed in the project. Use when selecting a workflow for non-trivial work or resuming an existing task.
---

# Project Workflow

Select and order installed skills. Open each rule or skill when its stage starts, before the
decision or action it governs. Read linked references only at the stage named below.

## Start here

1. Use the project guidance supplied by the active client. Follow applicable local policy
   links and consult additional guidance as needed.
2. Read `{{KIT_DIR}}/PROJECT_RULES.md` for installed modules and their composed rules. Work from
   those contributions directly. Apply session-start contributions once and open only relevant
   memory or handoff context.
3. For an existing task, start from its path or effort index, then resolve the owner of the
   first observable result. Questions and audits need no task record. For any versioned change
   use [branch-router](../branch-router/SKILL.md). For development start or resume, complete its
   preflight before creating or updating the task, changing its status or editing implementation
   files. If HEAD is unavailable, report it and leave SHA and target unresolved.

## Route by intent

For non-trivial work, briefly state the selected route, owner, invariants and verification signal.
Treat mixed requests as separate routes with their own authorization.

| Intent | Open at the point of use |
|---|---|
| Question | Relevant project evidence. With Learning, use `teach` for requested learning or `explain-simply` for an accessible explanation. |
| Audit / review | With Quality, use `consistency-check` for pattern audits, `novice-lens` for readability or `review-gate` for an explicitly requested independent review. Keep an audit read-only. |
| Planning | After branch routing, use `grill-me` for decision exploration or `wayfinder` for multi-session work (Exploration, when applicable). Read the design gates in [before writing](references/before-writing.md) before drafting. With Tasks, use `ants` and `write-task` to shape the plan. |
| Bug | After branch routing, use `bug-triage` before diagnosis and `bug-fix-trace` for runtime confirmation and corrective work (Bugs). Use the implementation route for authorized probes and fixes, and record thematic evidence with Bugs. |
| Documentation initialisation | After branch routing, check the installed inventory for Knowledge. With Knowledge, complement existing guidance using its initialisation rules and `doc-pattern`. |
| Implementation | After branch preflight, follow the stages below. |
| Pull request | Resolve the source and target. Use [verification](references/verification.md) for applicable delivery and acceptance checks before opening the requested pull request. |
| Release preparation | Resolve branch, included changes and release target. Read [verification](references/verification.md) at the delivery checks. Push the verified candidate when authorized. A later default-branch merge uses the Merge route. |
| Merge | Resolve exact source, SHA and target with `branch-router`. Use [verification](references/verification.md) for applicable delivery and acceptance checks before merging. With Quality, obtain `review-gate` approval before merging into DEFAULT_BRANCH or for a requested independent review. A source change invalidates approval. After an explicitly authorized merge, apply `merge-integrity` immediately (Quality). |

### Implementation stages

1. **Prepare.** With Quality, use [before writing](references/before-writing.md) for applicable
   design gates before drafting. Check for growth, lifecycle and runtime-cost risks and carry
   applicable design input into the task before finalizing it. With Tasks, use `ants` and
   `write-task` for meaningful work. For a small isolated edit with an existing task, follow
   its contract directly. Use `write-task` to create or restructure a task.
2. **Before the first code edit.** With Quality, apply `validate-task` when its triggers apply,
   including a change to an external contract within a single layer. Confirm the affected
   contract before editing when the skill requires approval. Then open and apply `next-change`
   and `reuse`, in that order. Use [before writing](references/before-writing.md) for triggered
   additional gates.
3. **After the patch.** If the task specifies all applicable checks, run them directly.
   When checks need selecting or reconciling, use [verification](references/verification.md)
   before running them. Apply the installed task-validation contributions. With Quality, read
   and apply `done-check` after technical checks pass. Use the handoff section when handing off.

## Missing capabilities and permissions

Use project-local skills through the active client's mirror. Consult only the relevant
entries in `{{KIT_DIR}}/kit.json` when ownership is unclear. Available global skills or catalogs do not activate modules. An absent module
adds no obligation. Without Tasks, keep the short plan and verified evidence in the response.
Without Bugs, use the existing task or response for evidence. Honor independently required checks.
If an installed skill or a required check is unavailable, report the gap, use `workflow-doctor`
for suspected installation integrity, and suspend only the dependent action.

Without Knowledge, explicitly report
"Knowledge is not installed" and suspend initialisation writes. Do not
create a task, memory entry, alternate index/annex, or rewrite CLAUDE.md/AGENTS.md as a substitute.
Continue any independently authorized code change.

No route authorizes launching agents, creating/switching branches, committing, pushing, merging
or publishing. Preserve the user's scope and existing exact authorization.

## Integration proof before expansion

Identify any uncertain integration that could invalidate the solution. Prove the smallest real
end-to-end slice first; when task tracking is installed, record it as the first ANTS step.
A mock of the uncertain boundary is not runtime proof. Record outcomes and limits before expanding.
When proof fails or is unavailable, suspend dependent expansion and report the gap.
When it succeeds, continue the authorized scope. Preserve applicable lifecycle and cleanup guarantees.

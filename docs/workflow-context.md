# Workflow context measurements

Keep the active task, its resume point and evidence available across sessions. Limit
preparation to the rules needed for the current decision.

## Scoped implementation

The session hook points to branch files. Project rules select installed contributions.
The router calls branch preflight before development writes. Tasks selects the existing
record. Quality still requires a targeted search and a next-change decision. Reuse now
runs in the current context without a forced model or separate exploration session.
Creation and restructuring use `write-task`. A new risk interrupts affected edits and
reopens the relevant checks. An external contract triggers confirmation even in one file.

## Installed instruction bytes

Comparison on 2026-12-13 with Node 26.13.0 against 0.9.2 at `8886502`.
Fresh installations used `TASKS_DIR=planning notes/tasks` and disabled global exports.

| Scenario | Baseline | Candidate |
|---|---:|---:|
| Minimal, scoped | 15,821 | 12,985 |
| Continuity, scoped | 16,159 | 13,323 |
| Tasks, Memory, Quality, Bugs, scoped | 23,385 | 15,316 |
| Same modules, external contract and design risk | 25,279 | 18,644 |
| Complete, scoped | 28,592 | 20,523 |

Count one copy of PROJECT_RULES.md and the Codex SKILL.md files for project-workflow,
branch-router and ants. With Quality add next-change and reuse. The scoped scenario
is an existing task with a local edit outside JS/TS and no design trigger. Include
before-writing.md for the baseline with Quality and for both sensitive paths. Add
validate-task for the sensitive path. Exclude project inputs, environment, tool calls,
additional domain gates, client metadata and generated answers. These are file sizes.
Actual reads, tokens, routing decisions and latency require native session traces.

Run `node --test --test-name-pattern='project workflow distribution' tests/modules.test.mjs`
for the first three scoped budgets. The ceilings allow some wording changes. Recheck
the path and its triggers before raising a ceiling. Updates from the baseline on all
four module selections preserved a sample resume section and passed doctor.

## Verification output

On a single failing command printing 100,000 padded characters followed by a diagnostic,
combined JSON and stderr fell from 100,195 bytes to 2,316 with [summary mode](project-checks.md#short-verification-output).
Both runs reported command exit 17 and CLI exit 1. Sizes vary with temporary paths and
timing. Keep the full log for any evidence needed after the session.

## Remaining cost

The complete profile still loads 10,368 bytes of composed rules, including Knowledge
initialisation instructions. Measure their use in fresh sessions before splitting them.
Compare a resumed task and a late contract change with the same model, tools and checks.
Verify the last signal, unresolved limits and next action before comparing costs.

# Verification and closure

## Technical verification

- Run required task and project checks. Reuse equivalent evidence already obtained on the current change; run remaining configured checks through `ants verify --summary`. Use `ants verify --phase quick` when `QUICK_CHECK_COMMAND` is configured for local verification. Honor `PACKAGE_CHECK_SCOPE` and any required wider check.
- Before a PR or merge, use `ants verify --phase delivery` for the configured delivery check, or the standard checks when no delivery command is configured. Use `ACCEPTANCE_PROCEDURE` for any applicable manual check and report what was observed.
- When runtime validation is needed, use `DEV_COMMAND` with `DEV_SERVICES` and confirm the `DEV_READY` signal when configured. Treat `PERFORMANCE_CHECK` as the project's measurement procedure when the performance route applies.

## Evidence

Use the existing task's Validation section (or the response for taskless work). For each relevant
criterion, record the command or observation, actual exit/outcome, covered scope, limits and a
result link when available. Identify the tested code state (commit or HEAD with relevant local
changes) and environment when material. Reuse an existing result only while its code, check and
contract remain applicable; otherwise mark it historical and rerun the affected check.

A successful `ants verify` covers the selected commands only. Compare the required criteria with
those results: a missing, skipped, failed or stale required check blocks closure. An unavailable
manual/runtime check stays unverified. A public contract must have evidence from its consumer
boundary, even when internal tests pass. Use the actual command exit, including when output is
filtered. A doctor pass proves installation integrity; native behavior needs separate evidence.

## Validate and record

Apply installed task-validation contributions once after technical verification. {{route:implementation.after-checks|Apply | and | before closing.}} Reuse this verdict while its evidence holds. Record the decision with the evidence. Never claim review or commit from implementation alone.

When creating, growing or splitting a workflow document under `{{TASKS_DIR}}`, use [doc-pattern](../../doc-pattern/SKILL.md).
{{when:closure.record|Record durable results with:}}
{{routes:closure.record}}

## Handoff

Apply installed before-handoff contributions before replacing a handoff.
{{route:handoff.relay|Use | and |.}}
Never start an unrelated effort automatically.

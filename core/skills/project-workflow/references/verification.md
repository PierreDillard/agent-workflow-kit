# Verification and closure

## Technical verification

- Run required task and project checks. Reuse equivalent evidence already obtained on the current change; run remaining configured checks through `ants verify --summary`. Use `ants verify --phase quick` when `QUICK_CHECK_COMMAND` is configured for local verification. Honor `PACKAGE_CHECK_SCOPE` and any required wider check.
- Before a PR or merge, use `ants verify --phase delivery` for the configured delivery check, or the standard checks when no delivery command is configured. Use `ACCEPTANCE_PROCEDURE` for any applicable manual check and report what was observed.
- When runtime validation is needed, use `DEV_COMMAND` with `DEV_SERVICES` and confirm the `DEV_READY` signal when configured. Treat `PERFORMANCE_CHECK` as the project's measurement procedure when the performance route applies.

## Validate and record

Apply installed task-validation contributions once after technical verification. {{route:implementation.after-checks|Apply | and | before closing.}} Reuse this verdict while its evidence holds. Record checks actually run and their limits in the existing task. A doctor pass proves installation integrity. Native routing needs
separate evidence. Never claim review or commit from implementation alone.

Before writing under `{{TASKS_DIR}}`, follow the mandatory [doc-pattern](../../doc-pattern/SKILL.md).
{{when:closure.record|Record durable results with:}}
{{routes:closure.record}}

## Handoff

Apply installed before-handoff contributions before replacing a handoff.
{{route:handoff.relay|Use | and |.}}
Never start an unrelated effort automatically.

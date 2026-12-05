# Verification and closure

## Technical verification

- Run the task's required checks and the applicable configured `ants verify` check.
  For local verification, use `ants verify --phase quick` when `QUICK_CHECK_COMMAND` is
  configured. Use `PACKAGE_CHECK_SCOPE` when configured to target the affected package.
- Before a PR or merge, use `ants verify --phase delivery` for the configured delivery check, or the standard checks when no delivery command is configured. Use `ACCEPTANCE_PROCEDURE` for any applicable manual check and report what was observed.
- When runtime validation is needed, use `DEV_COMMAND` with `DEV_SERVICES` and confirm the `DEV_READY` signal when configured. Treat `PERFORMANCE_CHECK` as the project's measurement procedure when the performance route applies.

## Validate and record

Apply the installed task-validation contributions after technical verification. With Quality,
then read and apply `done-check` before closing. Record checks actually run and their limits
in the existing task. A doctor pass proves installation integrity. Native routing needs
separate evidence. Never claim review or commit from implementation alone.

Before writing under `{{TASKS_DIR}}`, follow the mandatory [doc-pattern](../../doc-pattern/SKILL.md).
When Memory is installed, use `memory-report` only for verified reusable knowledge and reuse
the bug skill's evidence transfer. Honor Reporting's contributions and use `weekly-report`
for its reporting action.

## Handoff

Apply installed before-handoff contributions before replacing a handoff. With Continuity,
use `context-relay` at its trigger and `project-handoff` before ending unfinished work.
Never start an unrelated effort automatically.

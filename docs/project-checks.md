# Run project checks

## Run project checks

Set any of the following in the configuration passed to `ants init --config FILE` or in a
trusted configuration file passed directly to `verify`. Values use the same literal
`KEY=command` format as [project.env](../examples/project.env). `--config` supplies the whole
command set for that invocation. It also works in a Git project without ANTS installed.

| Key | Check |
| --- | --- |
| `TYPECHECK_COMMAND` | Type checks |
| `LINT_COMMAND` | Lint |
| `TEST_COMMAND` | Tests |
| `BUILD_COMMAND` | Build |
| `ACCEPTANCE_COMMAND` | A task-specific acceptance script |

~~~sh
npx ants-kit verify
npx ants-kit verify --config ./project.env --json --timeout 120
npx ants-kit verify --integrity
~~~

In a terminal, `ants init` asks for the main checks and local startup settings. It suggests
commands from recognized package scripts when the package manager can be identified. The
questionnaire also uses recognizable workspace, CI, end-to-end testing and benchmark files
or settings from `--config` to decide which follow-up questions apply. Press Enter to
accept the displayed default or enter `:skip` to clear an optional answer. Installation
records answers without running the project commands.

Plain `ants verify` runs the standard checks in the table. Use `ants verify --phase quick`
to run only `QUICK_CHECK_COMMAND` after an edit, or `ants verify --phase delivery` to run
`DELIVERY_CHECK_COMMAND` when configured. If no delivery command is set, the delivery phase
runs the standard checks. Use the local startup and project-specific guidance in
[project.env](../examples/project.env) for checks that require the application or a manual step.

Standard commands run in the table order from the project Git root. They run through Bash with
the invoking user's permissions. Blank entries are omitted. `--integrity` adds the checks
shared with `doctor`, including module-defined document links and indexes when installed.
Those checks retain their declared warning or failure level. An integrity failure stops
verification before executable checks run.

`--timeout` sets the overall command budget in seconds (default 300). A timed-out command
fails verification and later commands are skipped once the budget is spent. A failed command
doesn't trigger an automatic retry. Rerun after a change when trying to fix a failure. On
Linux and macOS, keep verification commands in their original process group so the runner
can stop them on timeout or interruption.

Exit status 0 means at least one check ran and every selected check passed. With `--json`,
stdout contains the report and command logs go to stderr. The report records the requested phase
(`phase`), selected commands (`results[].command`), outcomes and durations. Redirect stdout to a
file if you want to link it as evidence. Compare selected commands with the task’s required
checks. A successful phase establishes the results of its selected commands. Record scope and
tested code state in the existing task Validation section. Rerun affected checks when their code,
contract or check changes.

## Short verification output

Use `ants verify --summary` for verbose checks. Each executed command writes combined
stdout and stderr to a private temporary log. The report includes its path, duration and
exit code or termination status. Failures include the last 2,048 bytes of output. Inspect
the log for earlier diagnostics. With `--json`, these fields are `logPath` and `tail`.
The same checks, timeout and exit rules apply. Integrity warnings remain visible.

Logs may contain sensitive output. Keep needed evidence privately, remove disposable
logs after review and avoid relying on temporary files for long-term handoff.

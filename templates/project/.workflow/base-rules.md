# Portable workflow rules

Read `{{KIT_DIR}}/kit.env` and the installed modules below. Apply only their contributions.
Discovering an available module or user-global skill never activates its project behavior.
Use `branch-router` for branch policy and `project-workflow` for non-trivial requests.
Load the smallest relevant context. Record only checks actually run and their limits.
Mandatory writing pattern: every document written under `{{TASKS_DIR}}` is an ultra-short
index per theme routing to annex files, or an annex holding the content of a single theme.
Use `doc-pattern` before creating, growing or splitting such a file; it has no opt-out, and
content in an index, or an unlinked annex, is a defect to repair in the same action.
Never create branches, commit, push, merge or mutate external systems without user authorization.
Module-owned skills live under `.claude/skills/`; `.codex/skills/` contains generated mirrors.
Module manifests own behavior; `{{KIT_DIR}}/kit.json` records the installed selection and ownership.

## Documentation impact

After technical validation of a significant change and before closure, apply the relevant
documentary `task-validation` contributions. Use the diff and verified evidence to select families,
then read only the relevant index rows and sections. For an isolated change with no documentary
impact, use a brief rationale without opening indexes. Skip absent optional families unless local
policy requires them. Where ECOSYSTEM exists, route changes to tools, services, major dependencies
or technical procedures through its existing owner.

Update stale content in its authoritative source. Link to existing coverage and preserve human decisions.
Record one verdict with rationale and evidence in the task's Validation section or the response:

- `NO_IMPACT`: no applicable update is needed.
- `UPDATED`: all required updates for this change are verified.
- `BLOCKED`: a required update lacks evidence, access or a decision. Keep closure pending.

Reuse the verdict at closure and handoff while its evidence still applies. If a later change
affects the verdict, reassess only the affected families after validation. At handoff, flag pending checks.

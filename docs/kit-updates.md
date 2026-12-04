# Workflow kit updates

## Preservation and lifecycle

The installed `{{KIT_DIR}}/kit.json` records modules, versions, selected IDs, settings, file owners and
hashes. `{{KIT_DIR}}/components.tsv` and `PROJECT_RULES.md` are derived. Never hand-edit managed outputs.
The CLI finds an installation through the pointer in CLAUDE.md or AGENTS.md, so a custom TASKS_DIR
needs no extra option after installation.
`editable: true` marks initial user data: it must exist, but later edits do not block module additions.
The existing CLAUDE.md and AGENTS.md contents are preserved and receive only the workflow pointer.

Adding a module validates the current inventory and composes a complete plan before applying it.
A project lock prevents simultaneous kit writes. On a caught write failure, completed writes and newly
created directories roll back. A process kill or power loss is not covered by this in-process rollback;
inspect a leftover `.workflow-install.lock` before retrying. Dry run leaves the target untouched.

Repeating the same module/version/content/settings with add is a no-op, preserving edited user data.
Different content under the same ID requires the explicit update command below. Removal, remote
registries and automatic migration from the pre-module monolithic inventory are not implemented.
Changing the user-export destination is not a migration: existing exports must already be present
at the explicitly selected or WORKFLOW_USER_ROOT-overridden destination.

## Update an installed kit

The update always runs the runtime of the kit version you invoke, never an older runtime installed
in the target. npx downloads the requested package version; nothing else is fetched or substituted.

```bash
# Interactive: summary, confirmation, then exactly the previewed plan.
npx ants-kit@latest update
# Two-step, reviewable: full diff and fingerprint, then apply that exact plan.
npx ants-kit@latest update --dry-run
npx ants-kit@latest update --expect-plan PLAN_FINGERPRINT
```

`--yes` applies the previewed plan without a question, for scripts. Without a terminal and without
`--yes` or `--expect-plan`, the update refuses to write. From a clone of the kit, `bash module.sh
update --target PATH` accepts the same options.

A package source is identified as `name@version` plus a SHA-256 fingerprint of the delivered package
inputs; its order is enforced by version checks. A Git checkout is identified by its full HEAD SHA,
working-tree dirty state and the same fingerprint, including selected external module assets.
Optionally supply `--revision FULL_SHA` on both commands to require that exact checked-out HEAD;
a branch name, shortened SHA, a different commit or a package source is refused. Dirty checkout content is identified by that fingerprint;
HEAD alone is never presented as the delivered revision. External installed modules require their
source with `--module PATH` or `--catalog DIRECTORY`; discovery does not add them to the selection.

The preview shows source identity, installed module versions, preserved files, content differences
and file hashes. Binary changes show hashes. A conflict exits unsuccessfully with its path/cause
before any target mutation. Text diffs are a contiguous replacement block, not a minimal edit script.
Applying requires the exact preview fingerprint; any relevant source, inventory, managed file or
editable-file change makes the plan stale. Re-preview after a change. The source and target are
checked again under the project lock before writes; destination bytes and mode are also checked
immediately before replacement.

Update preserves selected module IDs, settings, configuration, project/user export destinations,
AGENTS.md/CLAUDE.md content, branch policy and all existing editable files. Unmanaged tasks, memories,
handoffs and local policies are not touched. Core files, module-managed non-editable files, both skill
mirrors, composed rules/components and inventory are updated through the existing transaction.
New editable template files may be created when unoccupied; existing user data is never reset.
Adding a required module, removing a managed file, changing ownership/editability/settings or
relocating exports requires an explicit migration and is refused. The one built-in migration moves a
0.1 root-level installation (`.workflow/`, `.workflow-kit.env`, `.workflow-kit.json`, `.claude/scripts/`,
`.claude/hooks/`) into `{{KIT_DIR}}`: configuration and branch policy keep their bytes, only the pointer
block of CLAUDE.md and AGENTS.md is rewritten, verified old managed files are removed with their
emptied directories, and unmanaged files you added there stay in place. Numeric version downgrades and
ambiguous version transitions are refused; a prerelease may move to its release. Between two Git
checkouts, an installed known source SHA must be available and an ancestor of the candidate SHA;
otherwise the update is refused.

Old schema-1 inventories without source provenance are supported: existing hashes/modes still have
to match, but history and upgrade direction are reported as unknown. Acceptance of their exact plan
records the delivered source without inventing an old revision. This does not establish compatibility
with every historical installation; extra managed files requiring removal are refused as migrations.

Changed managed files or divergent global exports are conflicts, not files to overwrite forcibly.
After update, run `ants doctor` and the project's relevant checks. The doctor
verifies installation integrity; it does not prove native-agent routing or application behavior.
Repeating an unchanged update preserves all bytes. Caught write errors roll back the transaction;
power loss/process kill is not covered. Inspect a leftover `.workflow-install.lock` and the target
inventory/files before retrying after such an interruption. No Git operation, hook, application task
or external publication is performed by update.

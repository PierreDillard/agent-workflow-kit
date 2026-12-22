# Install and validate modules

## Add an external module

A module is a local directory containing `module.json` and its assets. Official modules and
external modules use the same manifest and installer. Node.js 18+ is required.

Start from [project-notes](../examples/modules/project-notes/module.json), a working external example:

```bash
npx ants-kit list --catalog examples/modules
npx ants-kit add --target /path/to/project --module examples/modules/project-notes --dry-run
npx ants-kit add --target /path/to/project --module examples/modules/project-notes \
  --set 'project-notes.title=My project notes'
```

`--catalog DIRECTORY` discovers child directories containing a manifest. Discovery does not select
or execute anything. `--module DIRECTORY` selects that module; `--modules id,id` selects catalog IDs.
Repeat either source option to supply more directories. Required dependencies are resolved from
installed modules and available catalogs and printed in the plan. No network download occurs.
Use `--profile minimal|continuity|complete` during initial installation; Complete has a fixed list
of nine official modules and never automatically activates external discoveries.

## Manual guidance

This checkout pilots [manual guidance](workflow-context.md#manual-guidance-contract)
for Quality's `reuse`, `validate-task` and `done-check`. Use the CLI from this checkout
until a release includes the pilot. In a new Git project, point `ants` at that CLI.

```bash
ants init --profile complete --guidance guided
ants doctor
ants guidance
```

The optional init flag sets the project level in the kit inventory. The installer
renders the fallback in PROJECT_RULES.md. Adding modules and updating preserve
the setting. Older installations without it use the default after updating.

### Choose a session level

`ants guidance light` prints a line to include in the first message of one session.
It does not launch a client or change files. For example, from a trusted project
root with Quality installed and a path without spaces, send it to Codex like this.

```bash
hint=$(ants guidance light) &&
  codex exec --ephemeral --sandbox read-only "$hint
Use [\$reuse]($PWD/.codex/skills/reuse/SKILL.md) to find existing price formatters. Read only."
```

Repeat with `standard` or `guided` in another session. The explicit local path
avoids [ambiguous names](native-validation.md). Check that the installed project
owns the skill before invoking it. Check the command status before starting the
client so an invalid choice cannot silently disappear.

Start a fresh session without the override to return to the project setting.
For a change within a chat, explicitly replace the earlier instruction using
the new output, or use the output of `ants guidance` without a level to reset.
The CLI reports the choice it resolves. It cannot inspect a running chat.
Clients must receive the message and be able to read local references to use
the extra help. Report unavailable help and keep all mandatory checks in force.
See [observed client behavior](native-validation.md#manual-guidance-pilot).

## Validate a module

Use an isolated Git checkout and a temporary `--user-root`, run installation or add with `--dry-run`,
then activate and run `{{KIT_DIR}}/scripts/workflow-doctor.sh`. Check that user data remains unchanged,
repeating activation is a no-op, and conditional contributions appear only with their companions.
Run `bash tests/run.sh` for the kit's integration, rollback and reporting tests.

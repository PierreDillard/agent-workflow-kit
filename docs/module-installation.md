# Install and validate modules

## Project-local installation

A plain `ants init` selects the `minimal` profile (`tasks` and `memory`) and
installs skills only in the project. Global exports are disabled by default.
Select other modules explicitly as needed.

To opt in to user-level skill exports, set `INSTALL_GLOBAL_SKILLS=true` in a
project configuration file and pass it to `ants init --config FILE`. Only skills
marked for global export are exported. `add` extends the selection with the
requested modules and their dependencies. `update` preserves the selection.
Both commands retain the installation's export preference. The `--local` option
controls Git tracking of the task directory independently.

`ants doctor` reports unmanaged same-name skill entry files in the configured
user-level `.claude`, `.codex` and `.agents` directories and the project's
`.agents` directory. It compares only known installed names and the relevant
`SKILL.md` bytes. A matching entry can still be visible twice; a different entry
can expose conflicting instructions. A symlink or unreadable path is reported
as unverified. These warnings do not establish client precedence, compare all
linked references or modify personal files. To investigate a warning, inspect the
reported path and use the explicit project skill path while resolving the copies
voluntarily. Managed exports already verified by the inventory are exempt from
these warnings; changed managed content remains an integrity failure.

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

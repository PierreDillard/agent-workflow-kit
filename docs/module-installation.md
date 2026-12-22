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

For the planned choice of guidance across sessions, see the
[manual guidance contract](workflow-context.md#manual-guidance-contract).
Choosing a profile determines which modules are installed.

## Validate a module

Use an isolated Git checkout and a temporary `--user-root`, run installation or add with `--dry-run`,
then activate and run `{{KIT_DIR}}/scripts/workflow-doctor.sh`. Check that user data remains unchanged,
repeating activation is a no-op, and conditional contributions appear only with their companions.
Run `bash tests/run.sh` for the kit's integration, rollback and reporting tests.

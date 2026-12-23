# Manifest and integration points

## Manifest version 1

```json
{
  "schemaVersion": 1,
  "id": "project-notes",
  "version": "1.1.0",
  "description": "A small notebook",
  "requires": { "memory": "^1.2.0" },
  "config": { "title": "Project notes" },
  "skills": [{ "name": "project-notes", "source": "skills/project-notes" }],
  "routes": [{ "intent": "closure", "slot": "record", "skill": "project-notes", "trigger": "only for a note the user requested" }],
  "files": [{ "source": "templates/notes.md", "target": "{{TASKS_DIR}}/notes/README.md", "editable": true }],
  "rules": [{ "id": "notes", "source": "rules/notes.md", "point": "task-validation", "when": ["tasks"] }],
  "checks": [{ "path": "{{TASKS_DIR}}/notes/README.md", "type": "index", "level": "warn" }]
}
```

Unknown fields are rejected. IDs use lowercase letters, digits and single hyphens; `core` is reserved.
Versions use `major.minor.patch`. Dependencies accept `^major.minor.patch` (recommended: the same
major, from that version onwards), an exact version, or `*`; no other range is implemented.
Missing dependencies, cycles, duplicate IDs and incompatible versions fail before
writing any destination. One component/file has one owner; destination collisions are errors.

| Field | Contract |
|---|---|
| `skills` | `name`, `source` directory with matching SKILL.md frontmatter; optional boolean `global` |
| `routes` | `intent` and `slot` from the fixed list below, `skill` owned by this module, optional one-line `trigger` |
| `files` | `source` file/directory, `target`, optional boolean `editable` (default false) |
| `rules` | Unique `id`, Markdown `source`, `point`, optional `when` array of module IDs |
| `hooks` | Unique `id`, module-owned managed `path`, `runner` (`bash` or `node`), `args`, `point`, optional `when` |
| `checks` | Owned `path` or `pattern` (`*` within one path segment), `type` (`file`, `json`, `timezone`, `links`, `index`), optional positive `maxBytes`, optional `level` (`fail` by default, or `warn`; a `pattern`, `links` or `index` check requires `warn`) |
| `config` | String defaults; override on first activation with `--set module.key=value` |

Collections other than identity fields may be omitted. A source path is relative to its module.
Sources and targets reject traversal and symlinks. File destinations are restricted to TASKS_DIR
(user data), `{{KIT_DIR}}/scripts/` (module scripts and hooks) and `.claude/agents/`. The rest of
`{{KIT_DIR}}` is reserved: the kit owns skills, runtime, client settings and shared rules; use the
corresponding contributions instead of overwriting them through `files`. Before 0.2, module scripts
went to `.claude/scripts/`; that destination is now refused.

Skills are always installed in project-local Claude and Codex directories, with identical contents.
`global: true` additionally exports both user-level mirrors if
`INSTALL_GLOBAL_SKILLS=true` is explicitly configured. Existing identical user exports
are retained; divergent exports refuse installation. Assets without template
markers preserve their bytes. Text templates support `{{TASKS_DIR}}`, `{{KIT_DIR}}` (the kit's
directory, `{{TASKS_DIR}}/.workflow`), `{{REPORT_TIMEZONE}}` and `{{module-id.setting}}`. JSON values are expanded after parsing, so quotes in settings remain valid.

The [manual guidance contract](workflow-context.md#manual-guidance-contract)
describes how to share one skill source across levels. No additional manifest field is required.

## Routes in project-workflow

`project-workflow` stays a skill in `.claude/skills/` and its `.codex/` mirror, but it is generated:
`ants init`, `add` and `update` render `core/skills/project-workflow/` with the routes of the installed
modules only. A route places one of the module's own skills at a named slot. Within a slot, routes
follow module resolution order (dependencies first, then sorted IDs), then manifest order. An empty
slot leaves no text, so a project never reads about a skill it does not have.

| Intent | Slots |
|---|---|
| `question` | `answer` |
| `audit` | `review` |
| `planning` | `explore`, `task` |
| `bug` | `diagnose`, `probe` |
| `implementation` | `prepare`, `design`, `gates`, `contract`, `before-edit`, `after-checks` |
| `closure` | `record` |
| `handoff` | `relay` |
| `merge` | `before-merge`, `after-merge` |

A route renders as `` `skill` trigger``: write the trigger as the end of that sentence, without
`|`, braces or line breaks. The generated files are managed: edit the module, then run `ants update`.
The doctor fails when a recorded route names a skill that is not installed.

## Integration points

- `session-start`: instruction fragments and executable hooks.
- `task-validation`: instruction fragments applied by the workflow agent when validating work.
- `before-handoff`: instruction fragments applied before replacing a handoff.

The core rules require a documentation impact verdict after technical validation of a
significant change and before closure. Knowledge and Memory contribute their own checks at
`task-validation`. Projects with an ECOSYSTEM family can use the same point to route changes
to the existing owner. A handoff reuses the recorded verdict while its evidence still applies.

Only session-start accepts executable hooks. Other points are instructions, not automatic shell
callbacks. A hook references a non-editable file declared by that same module; arguments are passed
without shell interpolation. Each hook has a ten-second timeout. Discovery, dry run, install and
doctor never execute module hooks. Hooks run at session start after activation, with a hash check.

`when` activates a contribution only when every listed module is installed; it does not install
those modules. Adding a companion later recomposes shared rules and activates matching hooks.
Dependencies run before dependents; unrelated modules use sorted IDs; contributions within a module
retain manifest order. Reporting's handoff fragment is a built-in example of conditional composition.

The doctor checks dependencies, managed hashes, the executable bit of managed files, mirrored skills
and declarative checks. Other permission bits are not compared: Git does not keep them, and a checkout
under umask 002 writes 0664 for a file recorded as 0644. Updating a managed file preserves its
installed permissions. If the kit changes whether the file is executable, the update applies the
kit's execute bits and keeps the installed read and write permissions.
`file` checks presence, `json` additionally parses JSON, `timezone` also validates its `timezone`
field, `links` requires every relative Markdown link to name an existing file, and `index` adds to
`links` the rule that every table row of an index carries a Markdown link, so a row routes instead
of holding content. A `warn` check is reported by the doctor without failing it, and installation,
add and update skip it. It checks no external services and makes no claim about the agent following
instructions.

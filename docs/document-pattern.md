# Document pattern and knowledge

## Document pattern

Every document an agent writes under `{{TASKS_DIR}}` must follow one pattern: an ultra-short index
per theme whose rows route to annex files, and annexes that each hold a single theme in `## `
sections, so a session loads one row, one annex and one section instead of a whole family. The
`doc-pattern` core skill is the authority (shape, 8 KiB index and 16 KiB annex budgets, splitting,
archiving and exemptions); `{{KIT_DIR}}/base-rules.md` states the obligation, and a module gives it teeth by
declaring `index` checks on the indexes it owns and `file` checks with `maxBytes` on its annexes.
A module that stores documents elsewhere than `{{TASKS_DIR}}` applies the same pattern.

## Find archived material

Start with `{{TASKS_DIR}}/history/README.md` only when a task needs historical evidence.
Follow the family index and open the relevant annex section. Keep current material in its active
family. When a file exceeds its budget, split current sections by theme and move superseded
material behind the archive indexes. Preserve links to evidence when moving files.

## Knowledge module

`knowledge` installs two editable indexes: `{{TASKS_DIR}}/APP.md` routes code flows
(flow → `doc/app/<flow>.md` → keywords) and `{{TASKS_DIR}}/DOC.md` routes verified domain facts
(theme → `doc/<theme>.md` → when to read). They hold project-specific knowledge the model cannot
know, never generic stack documentation. The doctor warns when an index exceeds 8 KiB, a theme
exceeds 16 KiB or an index links to a missing file.

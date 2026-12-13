---
name: branch-router
description: Resolve the current Git branch, its task workspace, merge direction and configured branch policy before any versioned change or merge. Use before any versioned change, branch creation or merge, and whenever work touches shared files or the default branch.
---

# Branch Router

Use current `{{KIT_DIR}}/kit.env` values (read once), then inspect `git status -sb` and `git branch --show-current`.

## Branch-owned context

Only for the corresponding modules listed in `{{KIT_DIR}}/PROJECT_RULES.md`, for branch `<branch>`:

- task index and contract: resolve through `{{KIT_DIR}}/PROJECT_RULES.md` (§ Task placement);
- branch memory: `${TASKS_DIR}/memory/<branch-with-slashes-as-dashes>.md`;
- handoff: `${TASKS_DIR}/handoff/<branch-with-slashes-as-dashes>.md`.

`<safe-branch>` is the exact branch name with `/` replaced by `-`. The branch directly selects
its memory and handoff; task paths may belong to an effort and remain valid across branch changes.

Use a known task path directly. Otherwise consult its index. Load only relevant memory themes.

## Routing and preflight

- `trunk`: work on `DEFAULT_BRANCH` only when the user authorizes it.
- `flat`: feature branches derive from and merge directly into `DEFAULT_BRANCH`; propose
  `FEATURE_BRANCH_PREFIX<slug>` when the current branch does not match the change.
  Before starting or resuming development, run the installed preflight from the Git root
  with the selected effort slug, before writing the task, index, status or implementation:

  ```sh
  sh "./{{KIT_DIR}}/scripts/git-hooks/pre-commit" task-start "<effort-slug>"
  ```

  Report a nonzero exit and stop before writing. Rerun after reaching the intended branch.
  Check the branch against the task intent even when the command succeeds.
- `custom`: read `{{KIT_DIR}}/branch-policy.md`; it is the only branch-policy authority.

Use the configured `DEVELOPMENT_BRANCH`, `INTEGRATION_BRANCH`, `TEST_BRANCH` and
`STAGING_BRANCH` to identify delivery targets by role. Apply `BRANCH_DELIVERY_RULES` to
the selected target when present. The configured branch strategy still governs the base
and merge direction for feature work.

Classify by change intent, not merely by the file touched. Mixed intents become separate atomic
changes. Never create, switch, merge, commit or push unless the user explicitly requests it.

Before implementation report the current branch, task path, target branch and expected merge
direction. For a requested merge into `DEFAULT_BRANCH`, also report the source HEAD SHA and require
an approved `review-gate` record for that exact SHA before performing the merge when Quality is installed. A source change
invalidates that approval. If the current branch is wrong, stop before editing and propose the exact
switch.

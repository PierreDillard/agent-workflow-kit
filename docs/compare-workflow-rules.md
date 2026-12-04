# Compare a rule change

## Compare a rule change

Use a Git-tracked record for the protocol, comparison results and evidence references.
With `--local`, Git ignores the tasks directory. To start tracking the record in that installation,
add only the chosen file before the baseline commit, substituting your tasks directory and record name:

```sh
git add -f -- "<TASKS_DIR>/refinements/<name>.json"
```

Git tracks subsequent edits to that file normally. The rest of the tasks directory stays local.

1. Install `quality` in the project. Request `workflow-retro` for a named task or incident.
   Proceed to a comparison when its verdict is `CANDIDATE`.
2. On a named integration branch, copy the [record template](../examples/refinement.json)
   to `<TASKS_DIR>/refinements/<name>.json`. Fill it in and commit it before drafting the
   candidate. That commit is the baseline. Pick a distinct validation case withheld from
   drafting and an unrelated negative control. Define the outcome for each case before the
   tests. The budget is per variant and case. Add `maxTokens` when token evidence is available.
3. From the baseline, prepare a separate candidate branch or worktree. In one commit, edit an
   existing project instruction in `AGENTS.md` or `CLAUDE.md`, or an existing project-owned
   `SKILL.md` in a client skills directory. The same instruction or skill can be changed for
   both clients in that commit. Keep the installation pointer intact. Changes to distributed
   skills belong in the kit or owning module's source repository and follow its review process.
4. Run each case on both revisions in fresh, isolated sessions. Match the model, tools, settings
   and task inputs. Keep earlier attempts in the linked evidence. Use `verify --json` wherever
   a command can measure the outcome. Record incomplete, inconclusive or over-budget trials.
   The promotion command requires a completed comparison within the registered budget.
5. On the candidate branch add the following fields to the record, preserving the original
   protocol. Then commit only the record. This new commit is the evidence tip.

| Field added | Content |
| --- | --- |
| `baseline` and `candidate` | Full commit SHAs |
| `results` | An object keyed by `reproduction`, `validation` and `negativeControl` |
| `decision` | An object with `reviewer` and `rationale`, identifying the human review |

Each result contains `baseline` and `candidate`. Each variant records `verdict` (`pass` or
`fail`), an `evidence` reference, `attempts`, and `seconds` rounded up to a whole second.
With `maxTokens` set, each variant also records `tokens`. Promotion requires the baseline
to fail the two target cases and the candidate to pass them. The negative control must pass
under both rules. The reviewer checks that the evidence supports the recorded outcomes and
that the candidate adds no blocking regression or unacceptable cost.

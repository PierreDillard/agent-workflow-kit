# Learn from bug traces

## Learning loop

Each confirmed bug ends with one learning verdict. Most verdicts stop at the trace. The loop
reuses the existing skills and adds no hook, command, ledger column or always-loaded rule.

1. `bug-triage` restates the failure and searches the matching theme for duplicates.
2. `bug-fix-trace` confirms the cause at runtime, adds a regression test and fixes the bug.
3. It records the incident in its thematic trace, the source of truth for the incident.
4. It tags the root cause and writes a learning verdict at the start of `Prevention`.
5. Only `PROJECT_KNOWLEDGE_GAP` reaches `memory-report`. Memory links to the trace instead of copying it.
6. Only `WORKFLOW_GAP` suggests a [retrospective](../modules/quality/skills/workflow-retro/SKILL.md)
   to the user, with links to the evidence. The agent does not run the retrospective without a request.
7. The retrospective checks the existing rule. It returns `NO_CHANGE`, `INSUFFICIENT_EVIDENCE` or a minimal `CANDIDATE`.
8. A candidate follows the [comparison protocol](compare-workflow-rules.md) and the
   [approved promotion](promote-workflow-rule.md) with `ants refine`.

| Verdict | Meaning | Next step |
|---|---|---|
| `PRODUCT_BUG` (default) | Local product defect | None: the trace is the whole record |
| `PROJECT_KNOWLEDGE_GAP` | Missing reusable project knowledge | `memory-report`, when Memory is installed |
| `AGENT_NONCOMPLIANCE: <rule>` | An installed rule covered the case but was not followed | Name the rule; never add or duplicate one |
| `WORKFLOW_GAP: <rule or none>` | A rule is missing, insufficient, contradictory or not triggered | Suggest `workflow-retro`, when Quality is installed |
| `INSUFFICIENT_EVIDENCE` | The evidence cannot separate the cases | Nothing is promoted or suggested |

Without Memory or Quality, the verdict stays in the trace and the rest of the workflow is unchanged.

## Recurrences

`Root Cause` starts with one class: `[lifecycle]`, `[leak]`, `[sync]`, `[contract]`,
`[regression]`, `[test-gap]`, `[architecture]`, `[skill-misuse]`, `[routing]` or `[other]`.
The agent compares causes in the theme it already read. A search in other themes uses the
tag alone and reads at most 10 matching rows, for example:

```sh
grep -n '\[contract\]' tasks/bugs/*.md | head -10
```

The trace cites the query. Independent confirmed incidents that miss the same guard form a
recurrence; a shared symptom does not. A wider analysis is a retrospective that the user
requests on a bounded list of named traces. Existing untagged rows stay valid.

## Learning levels

| Level | Where it stays | Promotion |
|---|---|---|
| Incident | Thematic bug trace | None |
| Project | Thematic project memory, linked to the trace | `memory-report` verdict |
| Framework | Retrospective candidate in the project | Independent evidence from several projects and explicit approval |

Repeated analysis reuses the suggestion or candidate already linked for the same rule, and
`workflow-retro` updates a matching record under `refinements/` rather than opening another.
No step sends project data to an external service or the public kit repository.

## Example

Two fixes in this repository share one cause, shown as the traces the loop would record.

| Date | Fix | Root Cause | Prevention |
|---|---|---|---|
| 2026-12-06 | `7e71e50` | `[contract]` The doctor compared all permission bits. Git keeps only the executable bit, so umask 002 checkouts looked modified | `PRODUCT_BUG` |
| 2026-12-06 | `679f14a` | `[contract]` Update rewrote installed permissions, with the same Git invariant | `PROJECT_KNOWLEDGE_GAP` |

The second trace finds the first with the `[contract]` search: two consumers miss one guard.
`memory-report` promotes one project rule: compare and preserve only the executable bit of
managed files, with links to both traces. The evidence does not show a workflow gap: `reuse`
already searches the owning code for duplicated logic, and the first commit message named
the update path. A third occurrence after that memory exists would be
`AGENT_NONCOMPLIANCE: reuse`, not a new rule.

## Context cost

Bytes loaded for one bug with Tasks, Memory, Quality and Bugs. The baseline is 0.9.3 at `d13b148`.
Each figure is one copy of `bug-triage`, `bug-fix-trace`, the bug index and any skill that the verdict loads.

| Path | Baseline | Candidate |
|---|---:|---:|
| `PRODUCT_BUG` | 5,504 | 4,750 |
| `PROJECT_KNOWLEDGE_GAP` | 5,504 | 6,482 |
| `WORKFLOW_GAP`, before the retrospective | 5,504 | 4,750 |
| Requested retrospective (`workflow-retro`) | 3,432 | 3,674 |

`PROJECT_RULES.md` is unchanged. The baseline always loaded `memory-report`. These are file
sizes, not tokens: actual reads and routing require native session traces.

## Limits

- Classification and tagging depend on the agent. The doctor does not check them, so existing ledgers stay valid.
- Recurrence covers only tagged traces.
- The automated tests check the installed contracts and compatibility. Agent behavior is
  proven only by the comparison protocol in isolated sessions.

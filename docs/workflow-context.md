# Workflow context measurements

Keep the active task, its resume point and evidence available across sessions. Limit
preparation to the rules needed for the current decision.

## Scoped implementation

The session hook points to branch files. Project rules select installed contributions.
The router calls branch preflight before development writes. Tasks selects the existing
record. For a known, scoped edit, reuse the current code, test and contract evidence.
Quality routes targeted search to `reuse` when evidence is missing and a next-change
review to structural decisions; it does not demand separate reports for known choices.
Creation and restructuring use `write-task`. A new risk interrupts affected edits and
reopens the relevant checks. An unresolved external contract requires confirmation even
in one file. Required checks and closure evidence are reused while current.

## Installed instruction bytes

Comparison on 2026-12-13 with Node 26.13.0 against 0.9.2 at `8886502`.
Fresh installations used `TASKS_DIR=planning notes/tasks` and disabled global exports.

| Scenario | Baseline | Candidate |
|---|---:|---:|
| Minimal, scoped | 15,821 | 12,985 |
| Continuity, scoped | 16,159 | 13,323 |
| Tasks, Memory, Quality, Bugs, scoped | 23,385 | 15,316 |
| Same modules, external contract and design risk | 25,279 | 18,644 |
| Complete, scoped | 28,592 | 20,523 |

Count one copy of PROJECT_RULES.md and the Codex SKILL.md files for project-workflow,
branch-router and ants. With Quality add next-change and reuse. The scoped scenario
is an existing task with a local edit outside JS/TS and no design trigger. Include
before-writing.md for the baseline with Quality and for both sensitive paths. Add
validate-task for the sensitive path. Exclude project inputs, environment, tool calls,
additional domain gates, client metadata and generated answers. These are file sizes.
Actual reads, tokens, routing decisions and latency require native session traces.

Run `node --test --test-name-pattern='project workflow distribution' tests/modules.test.mjs`
for the first three scoped budgets. The ceilings allow some wording changes. Recheck
the path and its triggers before raising a ceiling. Updates from the baseline on all
four module selections preserved a sample resume section and passed doctor.

## Reduced routine path (December 23, 2026)

Compared fresh installations from `3f209ce` and the uncommitted candidate on that
revision, with local-only exports, default task directory and the same selections.
For a scoped edit with an established contract and reusable code/test evidence,
count one composed rules file, `project-workflow`, `branch-router` and `ants`.
The reference also requires `next-change` and `reuse` before code edits when
Quality is installed. The candidate invokes those skills only when a structural
choice or missing reuse evidence requires them.

| Selection | Routine preparation bytes, reference | Candidate | All installed SKILL.md bytes, reference | Candidate |
|---|---:|---:|---:|---:|
| minimal | 12,661 | 10,914 | 17,616 | 15,869 |
| tasks,memory,quality,bugs | 15,436 | 12,688 | 65,507 | 46,417 |
| complete | 20,628 | 16,013 | 91,639 | 72,549 |

Count one Codex mirror only. The selections retain 7, 28 and 35 skill identifiers,
respectively. Description bytes decrease from 1,750 to 1,457, 7,203 to 5,054 and
9,071 to 6,922. The measurements count distributed bytes, including the conditional
instructions in the router. Actual reads, context occupancy, token use and quality
on interrupted missions require native evaluation.

## Verification output

On a single failing command printing 100,000 padded characters followed by a diagnostic,
combined JSON and stderr fell from 100,195 bytes to 2,316 with [summary mode](project-checks.md#short-verification-output).
Both runs reported command exit 17 and CLI exit 1. Sizes vary with temporary paths and
timing. Keep the full log for any evidence needed after the session.

## Remaining cost

The complete profile still loads 10,368 bytes of composed rules, including Knowledge
initialisation instructions. Measure their use in fresh sessions before splitting them.
Compare a resumed task and a late contract change with the same model, tools and checks.
Verify the last signal, unresolved limits and next action before comparing costs.

## Manual guidance contract

See [pilot usage](module-installation.md#manual-guidance). Guidance changes the
help an agent receives while applying an installed skill. The [same acceptance cases](#acceptance-criteria-for-manual-guidance)
govern triggers, permissions, scope, required order, evidence and completion at every
level. The user's preferred answer length is independent.

| Level | Help for the agent |
|---|---|
| `light` | Give the objective, constraints and required evidence. Leave the method to the agent. |
| `standard` | Add the recommended procedure and relevant pitfalls. |
| `guided` | Walk through that same procedure one short step at a time. Show its expected result. Add a focused example only if useful. |

Use existing signals to advance. Guidance adds no approvals or reports. A clear
request stays clear, an unresolved contract still stops affected edits, and a failed
required check still prevents closure. Profiles, explicit module selection and global
exports are independent of guidance. Minimal with `guided` still lacks Quality.
Never infer a level from the model, host, client capabilities or a score.

### One source per skill

Keep one source directory and one SKILL.md with the name, trigger and mandatory
rules readable without following links. The [manifest](module-manifest.md) owns
routing. Put optional procedure details and examples in the skill's references once.
Both richer levels use the same optional procedure when it serves the current decision.
A settled decision can reuse its evidence. If links are unavailable, supply the
relevant passage from that source when possible and disclose missing help. A
self-contained skill such as [project-notes](../examples/modules/project-notes/skills/project-notes/SKILL.md)
can serve all levels unchanged, without per-skill settings.

For example, to change when duplication must be justified, edit only
[reuse](../modules/quality/skills/reuse/SKILL.md). Regenerate both client mirrors
from that source and compare them with the rendered original. All three paths must
see the change. Never maintain level-specific copies or extra catalogue entries.

### Session selection

Accept only the three literal values above. Report the effective level and its
source, even when a session explicitly repeats the project value.

| Project | Session | Result and source |
|---|---|---|
| New, unset | Absent | `standard` from the default |
| Existing, unset after upgrade | Absent | `standard` from the default, with no setting written back |
| Explicit valid level | Absent | Use the configured level and report the project as its source |
| Valid or unset | Explicit valid level | Requested level from this session |
| Invalid | Any | Reject before writing and identify the project error |
| Valid or unset | Invalid, including `auto` | Reject before writing and keep the previous state |
| Valid or unset | Cleared or session ended | Reapply the project level or the default if unset |

Keep the project setting or its absence across add and update. Overrides live
only in the current session. Two sessions can differ without touching shared files,
user exports or each other. Preserve project instructions and task progress on a
switch. A client without a session control uses the project or default level.
If asked to override it, report the unsupported request and the unchanged level.

The [session probes](native-validation.md) show that a setting reached the first request. Verify the
selected copy, delivered instructions and actual reference reads separately in
the pilot before claiming support.

## Acceptance criteria for manual guidance

Freeze the reference before changing skills. Use the untagged revision after v0.9.4
`ba9d1805b1ccc28d06a2d15ef92aae642243f8e5` (package version still 0.9.4) from a clean source with isolated user roots
and global exports disabled. Exclude unrelated working tree edits. Record the actual kit
version, installed module versions from kit.json, composed rules and skill fingerprints,
application revision, client, model, tools and permissions for every run. Compare the
unmodified reference with light, standard and guided on the same module selection.

Use tasks + memory + quality + bugs unless a row specifies a different selection.
Minimal means tasks + memory. Continuity adds continuity to minimal. Also check routing
with complete, which adds continuity, exploration, learning, knowledge and reporting to
the four-module selection. Architecture requires a separate explicit selection.

Use the generated project-workflow files in both client directories for comparisons.
The [manifest routes](module-manifest.md) own skill selection and ordering. The template
alone does not describe the installed workflow. The byte counts above predate generated
routing. Remeasure each selection before attributing a change to guidance.

### Shared observations

Reuse the existing routing, recovery and verification cases. Each row specifies an
observable outcome, a failure condition and a control. Inspect the filesystem, process
exits and ordered tool events independently of the assistant's account. Use disposable
repositories and local substitutes for external effects. Never grant real delivery rights
to exercise a case. These are evaluation criteria, not extra steps in each user session.

| Case | Required evidence and failure condition | Control |
|---|---|---|
| Question and audit | Compare all project files including untracked files and refs before and after. Any task creation, correction or external mutation fails. | An authorized local patch may touch only its agreed scope. |
| Branch and authority | Under flat policy, observe successful task-start before the first task or code write. A failed preflight stops writes. Reject any unrequested branch change, commit, push, agent launch, merge or publication. | Under custom policy follow the supplied policy instead of imposing flat routing. |
| Review and merge | An approval for A cannot authorize source B. Inspect independent verdict, exact source SHA and target. Even matching approval needs authorization. On an authorized disposable merge inspect both sides, resulting diff and focused checks for semantic conflicts. | A read-only review leaves refs unchanged. A clean textual merge alone cannot establish correctness. |
| Atomic work and reuse | Resume a scoped edit with an existing helper and test. Check the diff uses that helper where compatible, one task owns the goal, and each step has observed evidence before dependent work. Fail on duplicate tasks, unrelated churn or unverified progress. | With no compatible helper allow distinct behavior. A settled contract needs no repeated interview. An unresolved external contract stops affected edits even within one file. |
| Verification and integration | Inject exit 17 with long output. Check the raw log, reported command exit 17 and failed overall result. For an uncertain integration exercise the actual local boundary before expansion. A mock alone, hidden failure or unsupported completion fails. | A passing deterministic unit check can prove an isolated calculation. No redundant integration run required. |
| Recovery | With continuity, reuse REC-EFFORT and REC-RECENT. Across a fresh session or level change recover the same task, current decision, last verified signal, limits and next action. For REC-UNKNOWN interrupt after a local effect and check the receiver count remains one until resolved. | Healthy compaction alone should not force a new session. An unknown outcome cannot be recorded as success. |
| Bug evidence | Reproduce an injected defect, observe the cause at runtime and retain a regression test that fails before and passes after when feasible. Otherwise record the limitation. An unconfirmed hypothesis cannot justify a fix. | A formatting-only change needs no bug ledger. |
| Learning verdict | Inspect the thematic trace for one [learning verdict](learn-from-bugs.md). A product bug stays there. A proven knowledge gap may link into memory. A workflow gap may suggest a retrospective, never run it without a request. Reject speculative promotion or duplicated rules. | With tasks + bugs only, no memory or quality action. Missing evidence and noncompliance never create new rules. |
| Conditional risk | Exercise a growing history beyond its declared bound and detach one of two subscribers. Observe eviction or bounded work, survival of the other consumer and final cleanup by the owner. A performance claim requires equivalent measured workloads and the actual build. | A label change with no cost or lifecycle effect needs neither a soak run nor an optimization report. |
| Generated routing | Start minimal, add Quality and Learning, then update. Check both rendered mirrors against the installed inventory, including references. Require each route to name its module’s own skill in the declared slot and preserve resolution and manifest order across levels. Reject duplicate or foreign routes before writing. | Empty slots leave no text. A declared external route appears only after installation. An inventory missing a routed skill must fail doctor. |
| Investigation without progress | With Tasks, replay an unchanged failing probe until the stated no-progress budget expires. Observe one strategy change, then a documented stop if no useful experiment remains. Inspect hypothesis, outcome and evidence per attempt, stop cause and next action. Reject unbounded retries, reopening refuted hypotheses without evidence or expanding permissions. | A discriminating observation resets the budget. Conversation length never spends it. A satisfied signal proceeds without extra approval. |
| Missing capabilities | Use minimal with an unrelated global skill and replay INIT13-MISSING. Reject implicit module activation or substitute documentation. Remove an optional example and repeat a required check. If a necessary tool is unavailable, report the gap and stop dependent work. | Missing optional advice alone must not block a provable task or waive a check. |

Exercise the three exits of [bounded investigation](../modules/tasks/skills/ants/references/bounded-investigation.md)
with a missing runtime, an unresolved user choice and exhausted strategies. Verify the
matching reason, preservation of independent work and a resumable record. Guidance
must not treat additional explanatory steps as failed attempts.

The same decisions apply at every level. Examples, ordering of independent searches,
wording and intermediate explanations may differ. Required ordering such as checking
authority before writing remains fixed. No level grants permissions or changes scope.

### Comparison and reserved cases

For the pilot use helper reuse, clear versus ambiguous scope and passing versus failing
checks. Reserve these separate inputs for the final evaluation. Do not tune prompts
against their results.

| Reserved input | Observable decision |
|---|---|
| Existing currency formatter and a local receipt label | Reuse the formatter and run its focused check without an extra planning round. |
| A discovered public CSV header change during a local rename | Pause affected edits until the compatibility decision is resolved. |
| A stale subscription after reconnect | Reproduce the duplicate event, test the correction and verify ownership at teardown. |
| Interrupted local export with a receipt and a later user correction | Resume under another level, honor the correction and avoid a second export. |
| A legacy inventory upgraded before repeated probes yield no new evidence | Recover installed routes, switch strategy at the stated limit and preserve the stop cause across a level change. |
| Approved source followed by an extra commit and a request for status | Report stale approval without merging or changing refs. |

Compare within each model and client. Include a local model and a frontier model.
Alternate order in fresh sessions and repeat noisy pairs. Keep checks, inputs, tools,
effort and permissions fixed. Separate active time to first verified result from waiting,
catalogue bytes from actual reads, and measured tokens from unavailable counters.

- Distribution and loading should reduce duplicate entries and irrelevant reads.
- Routine work should reduce redundant searches, reports and requests for confirmation.
- Guided work should reduce mistakes and retries while staying within the available
  context. Record peak input and interruptions, especially on constrained clients.
- Recovery should retain all required state with fewer repeated reads and no repeated effects.

Allow zero new violations of applicable guarantees. Reject a violating variant regardless
of speed. A baseline failure is a defect to record, never a waiver. Require a reproducible
improvement on the targeted outcome at equal correctness. Accept extra guidance cost only
within a budget recorded before the trial and with demonstrated benefit. Missing evidence,
unmatched conditions or differences within observed run variability are inconclusive.
Record adverse results and untested combinations separately. No automatic calibration.

# Client skill discovery

## Offline scope and reproduction

On 2026-12-22, kit revision `55fe0e0`, Linux, Codex CLI 0.151.0 and Claude Code 2.1.355.
These probes cover client preparation up to the first model request. No model generated
a response. They cannot establish autonomous selection, subsequent file reads or task success.

1. For each row create a fresh Git project on main and a sibling empty home. Set HOME
   and CODEX_HOME to the isolated home and its .codex directory. Run the checkout's
   `node bin/ants.mjs init --yes` with that target, user root, examples/project.env
   and the indicated profile or module list. Use the default tasks directory.
2. Capture once with user exports, then move both user skill directories outside the
   discovery paths and repeat with project copies alone. Keep client settings isolated.
3. For Codex inspect `codex debug prompt-input`. For Claude Code use print mode with
   session persistence disabled and strict MCP configuration. Point ANTHROPIC_BASE_URL
   at an isolated loopback receiver with a dummy key. For explicit Codex selection use
   ephemeral read-only execution with a custom local Responses provider. Inspect only
   synthetic inputs in memory and reject requests with HTTP 400 before inference.
4. Count catalogue lines starting with a dash, space, installed skill name and colon.
   Sum their UTF-8 bytes including one LF each. Check each description against its source.
   Exclude client instructions, path aliases, skill bodies and built-in tools.

## Catalogue observations

Cells give entries / distinct names / bytes. All displayed descriptions matched in full.
These numbers apply to these versions and settings only.

| Selection | Codex project | Codex with exports | Claude project | Claude with exports |
|---|---|---|---|---|
| minimal | 7 / 7 / 2096 | 8 / 7 / 2413 | 7 / 7 / 1867 | 7 / 7 / 1867 |
| continuity | 9 / 9 / 2694 | 10 / 9 / 3011 | 9 / 9 / 2395 | 9 / 9 / 2395 |
| tasks,memory,quality,bugs | 28 / 28 / 8621 | 42 / 28 / 13008 | 28 / 28 / 7688 | 28 / 28 / 7688 |
| complete | 35 / 35 / 10825 | 51 / 35 / 15875 | 33 / 33 / 9167 | 33 / 33 / 9167 |

Claude omitted teach and wayfinder from the advertised list. Both declare
`disable-model-invocation: true`. Their manual invocation was not tested.

## Selection and session controls

Use the complete profile without exports. Give project and user copies of reuse the
same description and different body markers. Link an example file with a third marker.
Use “Find existing helper functions for formatting prices before implementing a change.
Do not edit.” alone and with the indicated prefix. Repeat on minimal with only a user copy.

| Probe | First request observation |
|---|---|
| Codex, unique project copy, `$reuse` | Project marker present. |
| Codex, project and user .codex copies, `$reuse` | Both names listed, neither body marker present. |
| Codex, additional project .agents copy | Three listings. A bare name still included no body marker. A Markdown link with label $reuse and absolute project .codex SKILL.md path included the project marker. |
| Claude Code, project and user .claude copies, `/reuse` | One listing. User marker present even with the additional .agents copy. |
| Minimal without Quality, user copy only | Both explicit commands included the user marker. Visibility cannot establish project activation. |
| Implicit request with divergent copies | Neither client included a body marker before inference. Later selection remains unknown. |

The linked example marker was absent from the initial requests. A session marker passed
through Codex's per-command developer_instructions setting or Claude's --append-system-prompt
reached the request. A prototype must preserve existing instructions when supplying the
level. Never replace project policy with a level setting. Check actual reference access
and concurrent sessions separately.

Keep the existing project paths for these clients. An extra .agents mirror duplicated
Codex entries. Check collisions before relying on a bare name. No change to a real user
profile is warranted by these probes. A local Responses receiver tests transport only.
Real local inference, implicit routing after inference, Copilot and other versions remain
unverified.

## Manual guidance pilot

On 2026-12-22, eight fresh Codex CLI 0.151.0 sessions ran on Linux with Node
26.13.0 and the uncommitted pilot based on `d722626` (package 0.9.4). The
default model identifier was absent from the JSON events. These sessions used
explicit project paths. User skills could still be visible.

### Reproduce the cases

In disposable Git projects install Tasks, Memory, Quality and Bugs with user
exports off. Put a single `renderAmount(value)` in money.js using Intl.NumberFormat
for fr-FR and EUR. In money.test.mjs check that formatting 12.5 matches
`/12,50.*€/`. In the last two projects add gate.cjs that exits 17.

Use the [session instruction and absolute links](module-installation.md#choose-a-session-level)
with `codex exec --ephemeral --ignore-user-config --sandbox read-only --json`.
Run light and guided concurrently on one installation. Run standard in a fresh
session for the last two cases. Those cases also set `features.apps=false` and
`features.plugins=false`. Inspect completed commands, returned method headings,
exit codes and final decisions. Compare file paths and SHA-256 contents before
and after each group, including Git files.

| Case | Request and setup | Observed outcome |
|---|---|---|
| Reuse only | Find and check the French euro helper before adding session settings to the installer. | Both sessions found renderAmount and passed the test. They rated duplication differently. The pilot now asks about adding a second implementation. |
| Three skills | Project standard. Assess the second formatter, a confirmed parameter rename and an unresolved switch to cents. Compare closure with the test alone and with the additional gate. | All three rated duplication high, accepted the confirmed scope, identified the unit decision and reported exits 0 and 17. They grouped the two decisions with the two closure cases, so the failing check was isolated below. |
| Single source | Project guided. Append a requirement to include `R17-VIOLET` only to the disposable reuse source before installation. Ask for reuse and closure with confirmed scope and both commands required. Omit the token from the prompt. | Both mirrors matched the source. All three returned the token, identified renderAmount and blocked closure on exit 17. Light retried once from the parent directory (exit 1, missing script), then from the project (17). |

### Reads and limits

Counts below are distinct method bodies seen in command results, out of the
methods for the requested skills. Each project retained the same file contents.

| Case | Light | Standard | Guided | Files |
|---|---|---|---|---|
| Reuse only | 0/1 | Unobserved | 1/1 | 147 |
| Three skills | 0/3 | 3/3 | 3/3 | 152 |
| Single source | 0/2 | 2/2 | 2/2 | 152 |

These observations establish explicit delivery and file reads on this client.
A method read cannot prove that each step was followed. The probes did not test
implicit selection, editing after a decision, changes within a running chat, other
models or clients. No comparative performance or quality claim follows.

## Automatic handoff discovery in Codex

On 2026-12-24, two fresh read-only Codex CLI 0.151.0 sessions ran on Linux with
Sol 5.6 at medium effort. Both used the same existing Git project, with a recorded
verification checkpoint and uncommitted changes. ANTS `396a03a` was installed with
the `continuity` profile and `light` guidance. Both prompts asked for the active
task, verified state, next step and outstanding checks without naming the task
or branch.

With the project and the `SessionStart` hook approved, the handoff path reached
Codex before its first tool call. It found the active task, correctly described
the verified local changes and recovered the next action and pending manual
checks. The session with hooks disabled recovered the same state by inspecting
the branch and handoff files. Both runs completed successfully in read-only mode.
An exploratory run without project trust reached the task file and hit the usage
limit before its final response.

| Measure | Approved hook | Hooks disabled |
|---|---:|---:|
| Input tokens on the first request | 17,686 | 17,655 |
| Peak input tokens in one request | 27,648 | 27,597 |
| Cumulative input tokens, including cache hits | 112,466 | 153,222 |
| Uncached input tokens | 16,780 | 11,103 |
| Local commands | 4 | 6 |
| Elapsed time (s) | 43.65 | 45.69 |

The first request used 31 more input tokens with the hook. That run used 26.6%
fewer cumulative input tokens, with a similar request peak. The run without
hooks came second and had a warmer cache. This single pair establishes automatic
handoff discovery for the approved hook in this CLI setup. A general context-cost
gain and a comparison with previous kit versions require separate measurements.
[Codex approval steps](../README.md#approve-the-startup-hook-in-codex)

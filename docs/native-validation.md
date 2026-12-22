# Client skill discovery

## Scope and reproduction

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

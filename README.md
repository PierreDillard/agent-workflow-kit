# Agent Workflow Kit (ants-kit)

Agent Workflow Kit is a modular framework for coding agents. Turn a request into a testable task,
check what actually works, and pick up in a fresh chat from the last verified step. Your team can
read the tasks, decisions and handoffs as Markdown and keep them in Git.

[![npm](https://img.shields.io/npm/v/ants-kit)](https://www.npmjs.com/package/ants-kit)
[![CI](https://github.com/PierreDillard/agent-workflow-kit/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/PierreDillard/agent-workflow-kit/actions/workflows/ci.yml)

## Try it across two sessions

From the root of a Git project, with Node.js 18+ and npm, run the interactive setup.
The `continuity` profile includes tasks, memory and branch handoffs.

```bash
npx ants-kit init --profile continuity
npx ants-kit doctor
```

The questionnaire asks how you branch, check changes and start the project. Add `--yes` for defaults
or `--dry-run` to preview. `doctor` reports whether the installation is healthy. [Project checks](docs/project-checks.md)

1. **Start a task.** “We need to split the CSV exporter without changing its output. Find an existing test that captures today's behavior and record what it covers.”
2. **Before closing the chat.** “Leave a handoff for this branch. Link the task, record which checks actually ran, and name the next step.”
3. **Open a fresh chat on the same branch.** “Read the handoff. Which behavior is covered, what evidence do we have, and what should we do next?”

Look in `tasks/handoff/` to see what the next session can pick up.

### Approve the startup hook in Codex

1. Run `codex` from the repository root and approve project trust when prompted if you trust the repository.
2. In the interactive CLI, enter `/hooks`. Find the project `SessionStart` hook from `.codex/hooks.json`,
   review the command that calls `tasks/.workflow/hooks/show-handoff.sh` in a default installation,
   then trust that hook.
3. Start a fresh Codex chat on the same branch. If a recent handoff exists, the hook supplies its path
   at startup. Review and approve the hook again if Codex flags a changed definition.

[Codex hook review and trust](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks)

## What stays useful six months later?

| When you need to know… | Where to look |
|---|---|
| **“Why did we keep the old export format?”** | `tasks/DECISIONS.md` points to the decision. Project memory links reusable findings to their evidence. |
| **“Where does an export request go?”** | With `knowledge`, `tasks/APP.md` leads to the relevant flow and source. Short indexes let the agent read one theme and section at a time. |
| **“Can I safely extend this part?”** | `architecture` helps identify boundaries. `quality` guides tests and calls for independent review of the exact commit before it merges into the default branch. |

Superseded material stays accessible through a separate archive index. After a significant change,
Knowledge and Memory guide the agent to check only the documentation it affects. [Document and archive pattern](docs/document-pattern.md)

## Choose what your team needs

Plain `npx ants-kit init` starts with **tasks + memory**. Preview and add modules as you need them.

```bash
npx ants-kit add knowledge quality --dry-run
npx ants-kit add knowledge quality
```

| Need | Modules |
|---|---|
| Track work, preserve decisions and resume later | `tasks`, `memory`, `continuity` |
| Document flows and domain facts or teach a newcomer | `knowledge`, `learning` |
| Diagnose regressions, review changes and check architectural boundaries | `bugs`, `quality`, `architecture` |
| Clarify an idea or summarize a week's progress | `exploration`, `reporting` |

`npx ants-kit list` shows the module catalog. `ants verify` runs your configured checks.
The kit also supports default-branch protection and evidence-backed comparisons of workflow rules.
[Branch protection](docs/branch-protection.md) · [Continual workflow](docs/continual-workflow.md)

## You decide what gets shared and shipped

Commit `tasks/` to share project records, or use `--local` to exclude it in this clone.
The workflow calls for your authorization before Git writes such as commits and pushes.
`npx ants-kit@latest update` previews changes and preserves editable project records.
[Base rules](templates/project/.workflow/base-rules.md) · [Update guide](docs/kit-updates.md)

Claude Code and Codex have dedicated skills and hooks. GitHub Copilot can use compatible skills
from `.claude/skills/`. Installation checks run on Linux. [Validation scope](PUBLISHING.md)

[Documentation](docs/README.md) · [Report an issue](https://github.com/PierreDillard/agent-workflow-kit/issues) · [MIT license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)

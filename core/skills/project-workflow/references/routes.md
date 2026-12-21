# Routes by intent

| Intent | Open at the point of use |
|---|---|
| Question | Relevant project evidence. With Learning, use `teach` for requested learning or `explain-simply` for an accessible explanation. |
| Audit / review | With Quality, use `consistency-check` for pattern audits, `novice-lens` for readability or `review-gate` for an explicitly requested independent review. Keep an audit read-only. |
| Planning | After branch routing, use `grill-me` for decision exploration or `wayfinder` for multi-session work (Exploration, when applicable). Read the design gates in [before writing](before-writing.md) before drafting. With Tasks, follow Task placement. |
| Bug | After branch routing, use `bug-triage` before diagnosis and `bug-fix-trace` for runtime confirmation and corrective work (Bugs). Use the implementation route for authorized probes and fixes; repeated probes follow `ants` bounded investigation (Tasks). Record thematic evidence with Bugs. |
| Documentation initialisation | After branch routing, check the installed inventory for Knowledge. With Knowledge, follow its initialisation rules and `doc-pattern`. |
| Pull request | Resolve the source and target. Use [verification](verification.md) for applicable delivery and acceptance checks before opening the requested pull request. |
| Release preparation | Resolve branch, included changes and release target. Read [verification](verification.md) at the delivery checks. Push the verified candidate when authorized. A later default-branch merge uses the Merge route. |
| Merge | Resolve exact source, SHA and target with `branch-router`. Use [verification](verification.md) for applicable delivery and acceptance checks before merging. With Quality, obtain `review-gate` approval before merging into DEFAULT_BRANCH or for a requested independent review. A source change invalidates approval. After an explicitly authorized merge, apply `merge-integrity` immediately (Quality). |

Without Knowledge, explicitly report
"Knowledge is not installed" and suspend initialisation writes. Do not
create a task, memory entry, alternate index/annex, or rewrite CLAUDE.md/AGENTS.md as a substitute.
Continue any independently authorized code change.

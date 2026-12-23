# Routes by intent

| Intent | Open at the point of use |
|---|---|
| Question | Relevant project evidence.{{route:question.answer| Use | or |.}} |
| Audit / review | {{route:audit.review|Use | or |. }}Keep an audit read-only. |
| Planning | Route the branch first{{route:planning.explore|, then use | or |}}.{{when:implementation.design,implementation.gates| Read applicable design gates in [before writing](before-writing.md) before drafting.}}{{route:planning.task| Use | and |.}} |
| Bug | After branch routing, {{route:bug.diagnose|use | and |; }}use the implementation route for authorized probes and fixes{{route:bug.probe|; repeated probes follow | and | bounded investigation}}. |
| Documentation initialisation | After branch routing, check the installed inventory for Knowledge. With Knowledge, follow its initialisation rules and `doc-pattern`. |
| Pull request | Resolve the source and target. Use [verification](verification.md) for applicable delivery and acceptance checks before opening the requested pull request. |
| Release preparation | Resolve branch, included changes and release target. Read [verification](verification.md) at the delivery checks. Push the verified candidate when authorized. A later default-branch merge uses the Merge route. |
| Merge | Resolve exact source, SHA and target with `branch-router`. Use [verification](verification.md) for applicable delivery and acceptance checks before merging.{{route:merge.before-merge| Obtain | and |.}}{{route:merge.after-merge| Apply | then |.}} |

Without Knowledge, explicitly report
"Knowledge is not installed" and suspend initialisation writes. Do not
create a task, memory entry, alternate index/annex, or rewrite CLAUDE.md/AGENTS.md as a substitute.
Continue any independently authorized code change.

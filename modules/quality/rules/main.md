Follow `project-workflow` for design, contract and reuse gates before editing.
When the project configures executable checks, run the applicable `ants verify` command
(prefer `ants verify --summary` when supported). Record outcomes before `done-check`. Resolve failing required checks before closing.
Close with `done-check`. Before every merge into `DEFAULT_BRANCH`, run `branch-router` then `review-gate`.
Require an independent approve verdict for the exact source SHA; a source change invalidates approval.
Perform only an explicitly authorized merge, then run `merge-integrity`.
Before closing, check that documents written in this effort follow `doc-pattern` and repair violations.

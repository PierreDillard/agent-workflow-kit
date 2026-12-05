# Before writing

Read the section that applies at the current stage. Complete branch preflight before
development writes, including task records.

## Design gates

For planning or implementation, apply these gates when Quality is installed:

- Growth with duration, item count, reconnects or lifecycle events → `soak-readiness` before
  `write-task`, `validate-task` or edits; carry its contract and overflow proof into the task.
- Before a code change, check whether the patch could increase execution frequency, work per
  item, subscriptions or retained data. If it could, or the effect is uncertain, use the
  preservation route in `perf-gate` before editing. A stated performance claim uses the
  optimization route and its fixed measurement protocol.

## Implementation gates

With Quality, apply `next-change` and `reuse` in the order given by the router. Resolve these
additional gates when their triggers apply:

- `architect` before new/moved files or refactoring, `consistency-check` when introducing
  constructs across owning layers. Follow their design input before finalizing a task if it
  changes scope. `explicit-naming` applies to JS/TS code.
- Lifecycle ownership ambiguity → `resource-ownership`; failure propagation → `failure-containment`;
  uncertain API/type guarantees → `type-honesty`; utility replacement → `replace-not-add`.
- `tdd` for requested test-first development; `code-simplification` for clarity refactors.

An isolated change with an explicit contract skips inapplicable design/validation gates;
small diff size alone does not establish isolation. Shared state, external contracts or lifecycle
risk require the corresponding gates. `validate-task` follows its own applicability and approval
rules; an existing confirmed contract is not an excuse to skip technical verification.

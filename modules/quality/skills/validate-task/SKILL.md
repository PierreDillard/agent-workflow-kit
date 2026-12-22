---
name: validate-task
description: Confirm objective, invariants, ownership boundaries, scope and acceptance checks before ambiguous, contractual or multi-layer implementation, and after corrections that change them. Use when a request is ambiguous, contractual or spans several layers, before implementing it, and again after a correction changes its scope.
---

# Validate Task

## When to use

- Before a change that affects behavior, an external contract or more than one owning layer.
- When an implementation request leaves a product or architecture decision ambiguous.
- After a user correction changes an invariant, boundary or expected behavior.

Skip read-only questions and audits. Skip isolated explicit edits only when none of the
triggers above applies. A single file can change an external contract.

## Contract

Resolve facts from the task and code first. Cover the objective, expected behavior,
invariants, owners and source of truth, scope and exclusions, and acceptance checks.
Name forbidden layer mixing when several layers are involved.

Require explicit confirmation before editing. Reuse an already confirmed contract.
Otherwise present one checkpoint under 15 lines, asking only about open decisions
and confirmation. Stop affected edits until confirmed. After a correction or a new
architecture decision, confirm only the changed part. Avoid broad audits and
repeated checkpoints on each step.

For standard or guided help, use the [method](references/method.md). Skip it in light.

# Bounded investigation

This is the single rule for investigations that stop producing information. Other routes link
here instead of restating it.

## Progress

Progress is new information: a discriminating observation, a hypothesis confirmed or refuted by
evidence, or a failure reproduced or narrowed. Replaying an attempt without a changed hypothesis,
probe, input or observation level is repetition, not progress, even when it takes new commands.

## Budget

State the step's budget of attempts without progress with the step, sized to its risk and the
cost of its signal (typically two or three). Progress resets the budget; conversation length
never consumes it. Extend it only by naming the expected new evidence.

## Exit

When the budget is spent, change strategy once: another hypothesis, a more discriminating probe,
a smaller real slice or a different observation level. If no in-scope strategy remains, stop with
one explicit cause:

- `technical blocker`: a missing runtime, tool, access or environment. Record what would unblock
  it, mark the step `blocked` with that reason and continue only independent steps.
- `user decision required`: the next action depends on scope, a trade-off or an authorization not
  already given. State the decision and options; wait only on the actions that depend on it.
- `strategies exhausted`: no discriminating experiment remains in scope. Report the remaining
  unknown and what would resolve it.

The budget grants no authorization and is not a checkpoint: a satisfied signal proceeds without
confirmation, and stopping never widens scope or permissions.

## Record

Record each attempt in the task Validation, or in the response without a task: hypothesis,
outcome (`confirmed`, `refuted`, `inconclusive`) and evidence reference. Put the stop cause and
next action in the task's resume section, which a handoff links instead of copying. Refuted
hypotheses are not retried without new evidence.

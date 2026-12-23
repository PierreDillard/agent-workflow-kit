---
name: context-relay
description: Save the task resume point. Use when actual context limits or loss of recent decisions threaten continuation.
---

# Context Relay

On a platform context warning, compaction or observed loss of recent decisions, save the current
resume point using `ants` and `project-handoff`. Record unfinished work and uncertain effects as
such; finish the current step only if it can safely be verified with the available context.

Continue from the saved task if the session can do so reliably. If context capacity prevents
continuing, give the user the task link and next action for a fresh session. Use actual platform
signals; never estimate remaining context from exchange counts or files read.

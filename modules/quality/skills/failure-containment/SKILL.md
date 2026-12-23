---
name: failure-containment
description: Use when a change can propagate an error across independent consumers or execution boundaries.
---

# Failure Containment

Identify the smallest owner of the failure and use the project's isolation mechanism (for example an error boundary for an independent React view). A local error must not unnecessarily disable healthy consumers. Surface the error, preserve required logging and recovery, and clean up affected resources.

For data-driven interfaces, handle applicable loading, empty, missing/malformed and error states according to the real contract before dereferencing data. Use type guards and handle distinct null/undefined semantics. Reproduce a relevant failure, verify the affected unit recovers or degrades safely and other consumers continue. Retain the regression evidence in `bug-fix-trace` when Bugs is installed, otherwise in the task.

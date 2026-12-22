---
name: reuse
description: Use before implementation, fixes and refactoring to find reusable code and tests.
---

# Reuse

Before coding, search the owning code and tests for the closest implementation. Reuse
current search evidence.

Report briefly with candidate paths, choice and reason, likely files and the risk of
duplicating behavior if a new implementation is added (low/medium/high and why).
Reuse a match, extend a near match, extract repeated logic.
Create only for distinct behavior, no close match or when coupling or clarity makes reuse
worse. Always identify any accepted duplication by path and justify it.

For standard or guided help, use the [method](references/method.md). Skip it in light.

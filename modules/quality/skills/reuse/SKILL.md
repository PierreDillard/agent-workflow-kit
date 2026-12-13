---
name: reuse
description: Use before implementation, fixes and refactoring to find reusable code and tests.
---

# Reuse

Before coding, search the owning code and tests for the closest implementation. Reuse
current search evidence. Start with domain terms, labels or symbols. Check relevant
components, hooks, utilities, services, state/selectors, types, configuration and local
conventions. Broaden only if the owner or a candidate remains unclear.

Report briefly with candidate paths, choice and reason, duplication risk (low/medium/high
and why), and likely files. Reuse a match, extend a near match, extract repeated logic.
Create only for distinct behavior, no close match or when coupling or clarity makes reuse
worse. Always identify any accepted duplication by path and justify it.

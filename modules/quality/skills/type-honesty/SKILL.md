---
name: type-honesty
description: Use when external data, nullable values or API types are uncertain; preserve runtime meaning and type guarantees.
---

# Type Honesty

Validate untrusted input before narrowing it. Use the actual runtime/API contract and explicit guards, including asynchronous changes in state. Never conceal an error by widening a type, casting away nullability, or treating unchecked data as valid.

Keep distinct values distinct: absent, null, empty and explicit deletion may mean different things. JavaScript defaults cover `undefined`, not `null`; normalize only when the receiving contract establishes equivalent meaning. Guard nullable dereferences before evaluating them. Test the changed boundary and record any unresolved modeling debt without changing an unrelated public contract.

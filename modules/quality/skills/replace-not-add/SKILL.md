---
name: replace-not-add
description: Use when replacing a utility to avoid duplicate behavior and preserve valid consumers of the old API.
---

# Replace, don't add

Find existing equivalents and their callers. Reuse or extend compatible code. When the contract permits a replacement, move callers and remove obsolete internal code in the same change; check for remaining references. Preserve public consumers or obtain an explicit migration decision before removing a public API. Verify the behavior and avoid unrelated removal.

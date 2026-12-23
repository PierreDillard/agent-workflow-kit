Follow `project-workflow` for applicable design and contract gates. Use `ants verify --summary` for configured checks still due; reuse equivalent current evidence and honor required wider checks. Apply `done-check` at closure and resolve failed or unverified required checks before closing.
Before a merge into `DEFAULT_BRANCH`, complete branch preflight and require independent `review-gate` approval for the exact source SHA. Any source change invalidates approval. Merge only with explicit authorization, then run `merge-integrity`.
Follow `doc-pattern` for affected workflow documents.

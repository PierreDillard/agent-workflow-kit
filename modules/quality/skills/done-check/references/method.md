# Checking completion

1. Match each criterion to a result on the current change. Flag missing evidence.
2. Inspect the actual exit status. For instance, a successful log filter can hide
   a failing test process. Resolve the discrepancy before relying on its output.
3. Review the diff against the five dimensions. After a fix, rerun affected checks
   and use the fresh evidence for the decision.

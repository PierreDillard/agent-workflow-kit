# Promote a rule change

## Approve, promote and reevaluate

On the clean integration branch at the baseline commit, review the patch and the evidence.
Run the preview as shown below, substituting the record path and the full evidence tip SHA.
The reviewer runs `promote` with the printed plan fingerprint after approving that exact
comparison. The branch fast-forwards to the evidence commit. A moved baseline requires
a new comparison. Promotion targets a feature branch so the normal review process still
applies before merging it into the default branch.

~~~sh
npx ants-kit refine plan --record tasks/refinements/example.json --tip "$evidence_tip"
npx ants-kit refine promote --record tasks/refinements/example.json --tip "$evidence_tip" --approve-plan "$approved_plan"
~~~

Monitor the outcome named in `reopenWhen` on subsequent tasks. If new evidence warrants
rollback, use the normal review process to run `git revert` on the candidate commit. The
evidence commit remains in history. Preserve counter-evidence when opening a new comparison.

The CLI checks the structure and provenance of the record. The comparative observations
come from the host agent sessions and the judgment comes from the human reviewer.

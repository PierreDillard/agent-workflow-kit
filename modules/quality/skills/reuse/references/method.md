# Finding a match

1. Search for domain terms, labels or symbols to identify candidates.
2. Compare inputs, outputs, tests and local conventions in the owning layer.
   Check relevant components, hooks, utilities, services, selectors or configuration.
3. Broaden only if the owner or a candidate remains unclear. Stop once you can
   justify reuse, extension or a distinct need.

For instance, two formatters may accept different units. Check what callers pass
before concluding that matching output on zero proves compatibility.

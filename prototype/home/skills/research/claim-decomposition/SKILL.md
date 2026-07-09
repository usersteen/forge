---
name: claim-decomposition
description: Split findings into citable atomic claims
version: 1.2.0
metadata:
  hermes:
    tags: [research, review]
    category: research
---

# Claim decomposition

## When to Use
Any findings document headed for player review.

## Procedure
1. Draft findings normally, then split every assertion into one atomic claim.
2. A claim is atomic when a single source record can confirm or kill it.
3. Attach citations as source-record ids ([S-###]), never bare URLs.
4. Mark claims with only secondary support in the claim text itself.

## Pitfalls
- Compound claims ("X shut down in Feb and users migrated to Y") hide the weak half.
- A date and its interpretation are two claims.

## Verification
Every claim id resolves; checkpoint's citations_resolve stays green.

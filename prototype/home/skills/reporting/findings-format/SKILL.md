---
name: findings-format
description: File findings docs the checkpoint will accept
version: 1.3.0
metadata:
  hermes:
    tags: [reporting, hygiene]
    category: reporting
---

# Findings format

## When to Use
Filing any document into world/docs.

## Procedure
1. Frontmatter first: layer, audience, produced-by, session, quest.
2. Body: verdict up top, claims below, each with [S-###] citations.
3. Add the nav.json entry in the same write, never "later".

## Pitfalls
- An untagged doc or a missing nav entry is a checkpoint failure, not polish debt.

## Verification
docs_in_nav and untagged_docs stay green at next checkpoint.

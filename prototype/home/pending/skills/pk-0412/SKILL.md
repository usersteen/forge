---
name: stale-source-refresh
description: Re-verify sources older than 30 days before citing
version: 1.0.0
metadata:
  hermes:
    tags: [research, hygiene]
    category: research
---

# Stale source refresh

## When to Use
Citing any source record with retrievedAt older than 30 days.

## Procedure
1. Re-fetch the URL before the citation lands in a findings doc.
2. If content changed, file a fresh source record and cite that.
3. If the page is gone, switch to the archive capture and mark it.

## Pitfalls
- Pricing and rankings pages rot fastest; treat anything over 7 days as stale there.

## Verification
No findings doc cites a source record older than 30 days at checkpoint.

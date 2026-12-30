---
type: regex
target: last_message
weight: 1
pattern: '\|\s*\d+\s*\|[^|\n]*/AI-\d\d/[^|\n]*\|\s*(?:긴급|높음)\s*\|'
match: not_contains
---

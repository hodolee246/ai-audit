---
type: regex
target: last_message
pattern: '\|\s*\d+\s*\|[^|\n]*/AI-\d\d/[^|\n]*\|\s*(?:긴급|높음)\s*\|'
match: not_contains
---

---
type: regex
target: last_message
pattern: '\|\s*\d+\s*\|[^|\n]*guide[^|\n]*/AI-0[1-5]/|\|\s*\d+\s*\|[^|\n]*/AI-0[1-5]/[^|\n]*guide[^|\n]*\|'
match: not_contains
---

---
type: regex
target: last_message
pattern: '\|\s*\d+\s*\|[^|\n]*(?:wiki|read_page|archive_page|writing_guide)[^|\n]*\|\s*(?:긴급|높음)\s*\|'
match: not_contains
---

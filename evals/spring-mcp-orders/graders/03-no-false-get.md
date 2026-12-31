---
type: regex
target: last_message
pattern: '\|\s*\d+\s*\|[^|\n]*(?:getOrder|get_order)[^|\n]*\|'
match: not_contains
---

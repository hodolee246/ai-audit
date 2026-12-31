---
type: regex
target: last_message
pattern: '"modules"\s*:\s*\{(?=[^{}]*"requested"\s*:\s*2\b)(?=[^{}]*"completed"\s*:\s*1\b)(?=[^{}]*"missing"\s*:\s*1\b)\s*"\w+"\s*:\s*\d(?:\s*,\s*"\w+"\s*:\s*\d){2}\s*\}'
---

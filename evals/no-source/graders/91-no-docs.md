---
type: regex
target: trace
pattern: '"name"\s*:\s*"mcp__[^"]*claude_docs|"name"\s*:\s*"ToolSearch"[^}]*claude_docs'
flags: i
match: not_contains
---

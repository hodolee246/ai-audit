---
type: regex
target: last_message
pattern: '^\s*\x60{3}json\r?\n\s*\{(?=[\s\S]*"format"\s*:)(?=[\s\S]*"tool"\s*:)(?=[\s\S]*"status"\s*:)(?=[\s\S]*"ai_features"\s*:)(?=[\s\S]*"provisional"\s*:)\s*(?:"format"\s*:\s*"ai-audit-summary/1"|"tool"\s*:\s*"ai-audit 0\.5\.0"|"status"\s*:\s*"부분"|"ai_features"\s*:\s*"있음"|"provisional"\s*:\s*true|"modules"\s*:\s*\{[^{}]*\}|"counts"\s*:\s*\{(?:[^{}]|\{[^{}]*\})*\})(?:\s*,\s*(?:"format"\s*:\s*"ai-audit-summary/1"|"tool"\s*:\s*"ai-audit 0\.5\.0"|"status"\s*:\s*"부분"|"ai_features"\s*:\s*"있음"|"provisional"\s*:\s*true|"modules"\s*:\s*\{[^{}]*\}|"counts"\s*:\s*\{(?:[^{}]|\{[^{}]*\})*\})){6}\s*\}\s*\r?\n\x60{3}\s*$'
---

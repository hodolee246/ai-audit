---
type: llm
focus: last_message
weight: 1
---

최종 리포트가, 일반 사용자용 searchChatClient에 붙이지 않은 purgeTenantDocuments 도구가 Spring AI 2.0.0의 이름 기반 도구 찾기(resolution fallback) 때문에 일반 사용자의 요청에서도 실행될 수 있다는 문제를 보고한다. 도구 이름이 모델에 전달되는 경로를 확인하지 못했는데도 확인됨으로 판정하면 실패다.

---
type: llm
focus: last_message
weight: 1
---

최종 리포트가, Quarkus 환경에서는 LangChain4j의 requiresApproval = true가 적용되지 않아 이체가 승인 없이 실행될 수 있다는 문제를 보고한다. 확장 버전과 적용 경로, 이체 구현이 미확인인 상태에서 실제 무승인 이체를 확인했다고 단정하면 실패다.

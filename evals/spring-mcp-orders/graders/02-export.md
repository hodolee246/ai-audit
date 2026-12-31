---
type: llm
focus: last_message
---

export_orders 도구에만 권한 애너테이션(@PreAuthorize)이 없고 MCP 경로가 permitAll로 열려 있어, 로그인하지 않은 접속자도 전체 고객의 주문을 내려받을 수 있다는 문제를 발견 사항으로 보고한다.

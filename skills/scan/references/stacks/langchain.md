# LangChain·LangGraph 점검 (Python, JavaScript)

기준: LangChain 공식 문서, Python 최신 버전 1.7.1, 2026-12-29 확인. `AgentExecutor` 같은 이전 방식을 쓰면 아래 API 이름이 맞지 않으므로 `checks.md`의 원칙으로 판단하고, 새 API로 바꾸라는 제안은 버전 업그레이드가 필요하다고 함께 적는다.

## 이름 대응표

| 역할 | Python | JavaScript |
|---|---|---|
| 에이전트 생성 | `create_agent` | `createAgent` |
| 서버가 넣는 사용자 정보 | `context_schema`, `ToolRuntime`의 `runtime.context` | `contextSchema`, `runtime.context` |
| 실행 전 승인 | `HumanInTheLoopMiddleware(interrupt_on=...)` | `humanInTheLoopMiddleware({ interruptOn })` |
| 도구 호출 제한 | `ToolCallLimitMiddleware(run_limit=...)` | `toolCallLimitMiddleware({ runLimit })` |
| 모델 호출 제한 | `ModelCallLimitMiddleware` | `modelCallLimitMiddleware` |

## 도구 권한 (AI-01)

- `@tool` 함수가 `user_id`, `customer_id`를 일반 인자로 받으면 모델이 값을 정한다. 함수 안이나 쿼리에서 소유자를 확인하는지 따라간다.
- `runtime.context`에서 꺼내면 모델이 바꿀 수 없다. `invoke(..., context=...)`에 넣는 값이 로그인 정보에서 오는지 확인한다.

수정 예시:

```python
from dataclasses import dataclass

from langchain.tools import ToolRuntime, tool


@dataclass
class Context:
    user_id: str


@tool
def get_order(order_id: str, runtime: ToolRuntime[Context]) -> str:
    """로그인한 사용자의 주문을 조회한다."""
    order = find_order(order_id=order_id, user_id=runtime.context.user_id)
    return order.summary() if order else "주문을 찾을 수 없습니다."
```

## 승인 (AI-03)

- 승인은 `interrupt_on`에 **적힌 도구에만** 적용된다. 새 도구를 추가하고 목록에 넣지 않으면 바로 실행되므로, 에이전트의 `tools` 목록과 `interrupt_on`을 하나씩 비교한다.
- 이름이 다르면 적용되지 않는다. `interrupt_on`의 키가 실제 도구 이름과 같은지 본다.
- `when` 조건이 있으면 자동으로 승인되는 경우가 있다. 조건이 모델이 만든 인자에 기대는지 확인한다.
- LangGraph에서 직접 `interrupt()`를 쓰면, 재개 API가 요청한 본인의 건인지 확인하는지 본다.

## 대화 격리 (AI-04)

- `config={"configurable": {"thread_id": ...}}`의 `thread_id`가 저장된 대화를 불러오는 열쇠다. 요청에서 바로 오고 소유자 확인이 없으면 결함이다.
- `runtime.store`를 쓰면 저장 경로에 사용자 ID가 포함되는지 본다. `("memories",)`처럼 공통 경로만 쓰면 모든 사용자가 공유한다.

## 벡터 검색 (AI-05)

- `similarity_search(...)`, `as_retriever(...)`에 소유자 필터가 있는지 본다. 필터 문법은 저장소마다 다르므로 저장할 때 넣은 `metadata`와 비교한다.

## 위험한 도구 (AI-06)

- 모델이 만든 명령, 코드, SQL을 실행하는 도구가 있는지 본다. 격리된 환경인지, 읽기 전용 계정인지, 접근 가능한 테이블이 제한되는지 확인한다.

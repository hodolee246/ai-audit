# LangChain·LangGraph 점검 (Python, JavaScript)

기준: LangChain 공식 문서, Python 최신 버전 1.7.1, 2026-12-29 확인. 직접 조립한 LangGraph와 MCP 연결은 2026-12-30에, JavaScript(최신 버전 1.6.16)의 도구와 승인은 2026-12-31에 추가로 확인했다. `AgentExecutor` 같은 이전 방식을 쓰면 아래 API 이름이 맞지 않으므로 `checks.md`의 원칙으로 판단하고, 새 API로 바꾸라는 제안은 버전 업그레이드가 필요하다고 함께 적는다.

## 이름 대응표

| 역할 | Python | JavaScript |
|---|---|---|
| 에이전트 생성 | `create_agent` | `createAgent` |
| 서버가 넣는 사용자 정보 | `context_schema`, `ToolRuntime`의 `runtime.context` | `contextSchema`, 도구 함수의 두 번째 인자 `config.context` |
| 실행 전 승인 | `HumanInTheLoopMiddleware(interrupt_on=...)` | `humanInTheLoopMiddleware({ interruptOn })` |
| 도구 호출 제한 | `ToolCallLimitMiddleware(run_limit=...)` | `toolCallLimitMiddleware({ runLimit })` |
| 모델 호출 제한 | `ModelCallLimitMiddleware` | `modelCallLimitMiddleware` |

## 도구 권한 (AI-01)

- `@tool` 함수가 `user_id`, `customer_id`를 일반 인자로 받으면 모델이 값을 정한다. 함수 안이나 쿼리에서 소유자를 확인하는지 따라간다.
- `runtime.context`(JavaScript는 `config.context`)에서 꺼내면 모델이 바꿀 수 없다. `invoke(..., context=...)`에 넣는 값이 로그인 정보에서 오는지 확인한다.
- JavaScript의 `tool(async (input, config) => ..., { schema })`에서 `input`은 모델이 만든 값이다. `schema`의 형식 검사(zod)는 소유자를 확인하지 않는다.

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

## 직접 조립한 LangGraph

`create_agent` 없이 `StateGraph`, `bind_tools`, `ToolNode`로 만든 코드에는 위 표의 미들웨어가 적용되지 않는다. 아래를 직접 확인한다.

| 볼 것 | 판단 | ID |
|---|---|---|
| 모델에 알려준 도구 | `bind_tools(...)`에 넘긴 목록이 모델이 고를 수 있는 도구다. 요청마다 목록을 만들면 만드는 함수를 연다 | AI-01 |
| 실제로 실행하는 곳 | `ToolNode(...)`나 `tool_calls`를 도는 반복문이다. 두 목록이 다르면 실제 실행 코드에서 허용하는 이름과 거부 조건을 확인한다. 선언만 하고 실행을 거절하는 도구는 빼고, 선언하지 않았어도 호출 가능한 도구는 포함한다 | AI-01 |
| 승인 | 실행 전 `interrupt()`나 별도 승인 경로가 있는지 본다. `interrupt_before`도 실행을 멈추지만 디버깅용이므로 재개 권한과 승인 확인 코드를 따로 본다 | AI-03 |
| 반복 제한 | `recursion_limit` 기본값은 1.0.6부터 10,000, 1.1.4부터 10,007단계라 비용 한도로 쓰기 어렵다. 직접 낮췄는지, 상태에 횟수를 세는 값이 있는지 본다. 1.0.6 이전의 기본값은 확인하지 않았다 | AI-08 |
| 사용자 값 | `config["configurable"]`이나 상태에 넣은 `user_id`가 도구까지 전달되는지, 모델이 만든 인자로 덮어쓸 수 있는지 본다 | AI-01 |

한 번의 `ainvoke` 뒤에도 앱이 [도구 요청을 직접 실행](https://docs.langchain.com/oss/python/langchain/models#tool-calling)할 수 있다. 호출 횟수와 관계없이 응답을 처리하는 코드까지 확인한다. 구조화 출력은 형식만 보장한다.

### MCP 도구 연결

- 현재 방식은 `MCPAdapter`의 `list_tools()`, 이전 방식은 `langchain-mcp-adapters`의 `MultiServerMCPClient`와 `get_tools()`다. 돌려받은 목록을 거르지 않고 `bind_tools`나 `create_agent`에 넘기면 목록을 다시 불러올 때 추가된 도구도 등록될 수 있다. 실제 실행 범위는 별도로 확인한다.
- 접속 주소와 접속 정보가 요청이나 DB에서 오면 `split-services.md` 4번을 함께 본다.

## 승인 (AI-03)

- 승인은 `interrupt_on`에 **적힌 도구에만** 적용된다. 새 도구를 추가하고 목록에 넣지 않으면 바로 실행되므로, 에이전트의 `tools` 목록과 `interrupt_on`을 하나씩 비교한다.
- 값이 `False`(JavaScript는 `false`)면 자동 승인된다. 이름이 다르면 적용되지 않는다. `interrupt_on`의 키가 실제 도구 이름과 같은지 본다.
- `when` 조건이 있으면 자동으로 승인되는 경우가 있다. 조건이 모델이 만든 인자에 기대는지 확인한다. 이 조건은 승인 뒤 다시 실행할 때 한 번 더 계산된다. JavaScript 공식 문서에 따르면 그때 `false`가 나오면 **거절했더라도 도구가 실행된다.** 시각이나 외부 상태처럼 바뀌는 값에 기대는 조건이면 결함으로 본다.
- 승인을 쓰려면 checkpointer가 있어야 한다. 메모리에만 저장하는 것(`MemorySaver`, `InMemorySaver`)을 운영에서 쓰면 재시작할 때 대기 중인 승인이 사라진다.
- LangGraph에서 직접 `interrupt()`를 쓰면, 재개 API가 요청한 본인의 건인지 확인하는지 본다.

## 대화 격리 (AI-04)

- `config={"configurable": {"thread_id": ...}}`의 `thread_id`가 저장된 대화를 불러오는 열쇠다. 요청에서 바로 오고 소유자 확인이 없으면 결함이다.
- checkpointer 없이 대화를 직접 저장하면(MongoDB, Redis, SQL) 불러오는 조건에 대화 ID와 사용자가 **함께** 들어가는지 본다. 이어 쓰기와 삭제도 같은 조건인지 확인한다.
- `runtime.store`를 쓰면 저장 경로에 사용자 ID가 포함되는지 본다. `("memories",)`처럼 공통 경로만 쓰면 모든 사용자가 공유한다.

## 벡터 검색 (AI-05)

- `similarity_search(...)`, `as_retriever(...)`에 소유자 필터가 있는지 본다. 필터 문법은 저장소마다 다르므로 저장할 때 넣은 `metadata`와 비교한다.
- 벡터 DB를 직접 부르면(`query_points`, `query`, `knn`) 필터 인자가 항상 전달되는지, 조건 목록이 비었을 때 무엇이 검색되는지 본다. Qdrant의 빈 `must`는 모든 문서를 통과시킨다.
- 모델이 Cypher나 SQL을 만들어 그래프 DB나 관계형 DB를 조회하면 AI-06도 적용한다.

## 위험한 도구 (AI-06)

- 모델이 만든 명령, 코드, SQL을 실행하는 도구가 있는지 본다. 격리된 환경인지, 읽기 전용 계정인지, 접근 가능한 테이블이 제한되는지 확인한다.

## 추적 서비스 (AI-10)

- Langfuse나 LangSmith 콜백을 붙이면 프롬프트, 응답, 도구 인자가 기록된다. 운영에서도 켜지는지, 개인정보를 가리는 설정(Langfuse의 `mask_otel_spans`나 이전 방식인 `mask`)이 있는지 본다.
- 직접 설치한 서버로 보내는지 외부 클라우드로 보내는지에 따라 피해가 다르다. 주소가 환경 변수면 `코드로 확인 불가`로 적는다.

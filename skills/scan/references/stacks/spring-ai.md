# Spring AI 점검 (Java, Kotlin)

기준: Spring AI 공식 문서 2.1.1, 2026-12-29 확인. Kotlin 전용 보안 지침은 공식 문서에서 찾지 못했다. 같은 API를 쓰므로 같은 기준을 적용하고 문법 차이만 감안한다.

## 1. 버전부터 확인

같은 코드도 버전에 따라 결함이 되기도 하고 아니기도 하다.

| 동작 | 바뀐 버전 | 이전 버전에서 볼 것 |
|---|---|---|
| 도구 실행 전 확인 `requiresConfirmation` | 2.1.0부터 제공 | 이 속성을 수정 방법으로 제안하지 않는다. 직접 만든 승인 절차가 있는지 본다. |
| 요청에 붙이지 않은 도구 실행 차단 | 2.0.1부터 기본값 | 모델이 이름만 대면 등록된 모든 `ToolCallback` 빈이 실행될 수 있다. |
| 도구 호출 횟수 제한(도구당 40회, 전체 150회) | 2.0.1부터 기본값 | 제한이 없다. |
| `SemanticCacheAdvisor`의 범위 지정 필수 | 2.0.2부터 필수 | 다른 사용자의 비슷한 질문에 같은 답이 나갈 수 있다. |
| 대화 ID 필수, `DEFAULT_CONVERSATION_ID` 삭제 | 2.0부터 | ID를 빠뜨리면 모든 사용자가 `default` 대화를 공유한다. |
| `ChatMemory` 대신 세션 메모리 권장 | 2.1.0부터 | `ChatMemory`는 3.0.0에서 삭제 예정이다. 쓰고 있다고 해서 결함은 아니다. |

1.x 패치 버전에 같은 변경이 반영됐는지는 대화 ID만 확인했다. `default` 대화 공유 문제는 1.0.7과 1.1.6에서 수정됐다(CVE-2026-41712). 나머지 항목은 1.x에서 이 표에 해당하면 `의심`으로 판정한다.

**붙이지 않은 도구 실행의 전제 조건:** 모델이 요청에 없는 도구 이름을 스스로 만들어 호출해야 한다. 도구 이름이 프롬프트, 이전 대화, 검색된 문서로 모델에 전달되는 경로를 코드에서 찾았을 때만 `확인됨`이고, 그렇지 않으면 `의심`이다. 도구가 하나도 붙지 않은 요청에서도 모델이 이런 호출을 만드는지는 확인하지 못했다.

## 2. 도구 권한 (AI-01)

모델에게 받는 값과 서버가 넣는 값을 구분한다. `ToolContext`는 모델에 전달되지 않으므로 사용자 식별자를 넣기에 알맞다.

| 코드 | 판정 |
|---|---|
| `@Tool` 메서드가 `userId`를 일반 인자로 받음 | 결함 후보. 서비스 계층에서 다시 확인하는지 따라간다. |
| `@Tool` 메서드가 `orderId`만 받고 `findById`로 조회 | 결함 후보. 소유자 조건이 없다. |
| `ToolContext`에서 사용자 ID를 꺼내 조회 조건에 사용 | 정상. 단, `.toolContext(...)`에 넣는 값이 로그인 정보에서 오는지 확인한다. |
| `.toolContext(Map.of("userId", request.userId()))` | 결함. 요청 본문 값은 사용자가 바꿀 수 있다. |
| `SecurityContextHolder`를 도구 안에서 사용 | 스트리밍이나 비동기 실행이면 다른 스레드에서 비어 있을 수 있다. 비었을 때 거부하는지 확인한다. |

수정 예시:

```java
import org.springframework.ai.chat.model.ToolContext;
import org.springframework.ai.tool.annotation.Tool;

public class OrderTools {

    private final OrderRepository orderRepository;

    public OrderTools(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @Tool(description = "로그인한 사용자의 주문을 조회한다")
    public OrderView getOrder(Long orderId, ToolContext toolContext) {
        Long userId = (Long) toolContext.getContext().get("userId");
        return orderRepository.findByIdAndUserId(orderId, userId)
                .map(OrderView::from)
                .orElseThrow(() -> new IllegalArgumentException("주문을 찾을 수 없습니다."));
    }
}
```

## 3. 위험한 도구의 등록과 승인 (AI-03)

- `defaultTools(...)`에 등록한 도구는 그 `ChatClient`를 쓰는 **모든 요청**에 붙는다. `.tools(...)`는 기본 도구를 대체하지 않고 추가한다. 요약처럼 외부 글을 읽는 기능이 같은 빈을 쓰면 AI-02로 이어진다.
- 2.1.0 이상에서 변경·발송·삭제 도구에 `requiresConfirmation = true`가 없는지 본다. MCP 도구처럼 직접 표시할 수 없는 것은 `spring.ai.tools.confirmation.tools`에 있는지 본다.
- `spring.ai.tools.confirmation.enabled=false`는 표시된 확인 절차를 끈다. 운영 설정에 있으면 결함이다.
- 멈춘 응답은 `chatResponse()`나 `chatClientResponse()`로 읽어야 알 수 있다. `content()`만 쓰면 확인 대기 상태를 놓쳐 기능이 동작하지 않는다.
- 승인을 처리하는 API가 **요청한 본인의 대기 건**인지 확인하는지 본다. 멈춘 응답을 화면에서 그대로 되돌려받아 실행하면 인자를 바꿀 수 있다.
- `spring.ai.tools.resolution.fallback.enabled=true`나 `resolutionFallbackEnabled(true)`는 요청에 붙이지 않은 도구까지 실행하게 만든다.

## 4. 대화와 캐시 격리 (AI-04)

- `CONVERSATION_ID`(1.x는 `ChatMemory`, 2.1은 `MemoryAdvisor`) 또는 `SessionAdvisors.session(...)`에 넣는 값을 거슬러 올라간다. `@RequestParam`, `@PathVariable`, `@RequestBody`에서 바로 오고 소유자 확인이 없으면 결함이다.
- **세션 메모리에는 소유자 필드가 없다.** 없는 ID는 자동으로 만들어지고, 있는 ID는 누구의 것이든 열린다. 2.1.0으로 올렸다고 해결되지 않으며 애플리케이션이 직접 소유자를 확인해야 한다.
- `SemanticCacheAdvisor`의 `scopeResolver`가 고정값을 반환하는데 답변에 개인 정보가 들어가면 결함이다. 요청값이 아니라 로그인 정보에서 와야 한다.
- `VectorStoreChatMemoryAdvisor`는 과거 대화를 시스템 메시지에 넣는다. 공식 문서도 인젝션 위험이 남는다고 설명한다. 도구가 있는 기능에서 쓰면 AI-02를 확인한다.

## 5. 벡터 검색 (AI-05)

- `QuestionAnswerAdvisor`와 `similaritySearch(...)`는 필터가 없으면 저장소 **전체**를 검색한다. 문서를 저장할 때 넣은 소유자 정보와 검색 필터를 비교한다.
- `VectorStoreDocumentRetriever`에 회사 필터를 설정했어도, 요청별 `FILTER_EXPRESSION`이 있으면 **요청별 필터가 우선**한다. 두 조건이 합쳐지지 않으므로 요청별 필터에도 회사 조건이 있는지 확인한다.
- `filterExpression("group == '" + value + "'")`처럼 문자열로 결합하면 `value`가 어디서 오는지 확인한다. 공식 문서 예제도 이 형태를 쓰므로 모양만으로 결함이라고 하지 않는다.
- 삭제할 문서 ID를 요청에서 받아 `delete(List)`에 넘기면 소유자 확인과 7번 표의 버전을 함께 본다.

## 6. 그 밖의 설정

| 항목 | 볼 것 | ID |
|---|---|---|
| MCP 서버 | HTTP 방식(`webmvc`, `webflux`)은 **기본적으로 인증이 없다.** 등록한 도구, 리소스(`@McpResource`), 프롬프트(`@McpPrompt`)를 누구나 나열하고 부를 수 있다. 2.1.x에서 protocol 생략 시 [SSE](https://docs.spring.io/spring-ai/reference/mcp/server/stdio-sse.html)의 `/sse`와 `/mcp/message`가 기본이고, [STREAMABLE](https://docs.spring.io/spring-ai/reference/mcp/server/streamable-http.html)은 `/mcp`가 기본이다. 경로 재정의와 접두사를 반영해 실제 경로별로 Spring Security 적용 여부를 확인한다. `localhost`만 열어도 브라우저를 통해 접근될 수 있다. `STDIO` 방식은 해당하지 않는다. | AI-09 |
| MCP 도구별 권한 | MCP 경로를 `permitAll()`로 열고 도구 메서드의 `@PreAuthorize`로 막는 방식이면, `@EnableMethodSecurity`가 있는지와 **빠진 도구, 리소스가 없는지** 하나씩 본다. 커뮤니티 모듈 `mcp-server-security`의 `validateAudienceClaim`은 기본값이 `false`라 수신 대상을 확인하지 않는다. | AI-09 |
| MCP 클라이언트 | 외부 서버 도구를 `McpToolFilter`로 골라 쓰는지 본다. 하나의 클라이언트 빈은 모든 사용자가 같은 MCP 세션을 공유한다. | AI-09 |
| 도구 오류 | 기본값에서는 `RuntimeException` 메시지가 모델에 전달된다. 메시지에 쿼리나 내부 주소가 있으면 답변으로 나갈 수 있다. | AI-07 |
| `SafeGuardAdvisor` | 단순 문자열 비교다. 유일한 방어라면 방어가 없는 것으로 본다. | AI-02 |
| `DecisionDocumentFilter` | 검사에 실패한 문서는 기본적으로 통과한다. 중요한 기능이면 `failClosed(true)`인지 본다. | AI-02 |
| 호출 제한 | `unlimitedCallsPerTool()`, `unlimitedTotalToolCalls()`, `spring.ai.tools.limits.*=-1`이 있는지 본다. | AI-08 |

운영 설정에서 아래 값이 `true`이면 AI-10이다. 기본값은 모두 `false`다.

- `spring.ai.chat.client.observations.log-prompt`, `log-completion`
- `spring.ai.chat.observations.log-prompt`, `log-completion`
- `spring.ai.tools.observations.include-content`
- `spring.ai.vectorstore.observations.log-query-response`

`SimpleLoggerAdvisor`도 요청과 응답 전체를 남긴다.

## 7. 알려진 취약점 (AI-11)

2026-12-29에 확인한 **일부 목록**이다. 최신 전체 목록은 <https://spring.io/security>에서 확인하도록 리포트에 안내한다.

| CVE | 조건 | 수정 버전 |
|---|---|---|
| CVE-2026-22738 (긴급) | `SimpleVectorStore`에서 필터 **키**에 사용자 입력 사용. 서버 코드 실행 | 1.0.5, 1.1.4 |
| CVE-2026-22729 | 필터 값에 사용자 입력 사용(JSONPath 방식 저장소) | 1.0.4, 1.1.3 |
| CVE-2026-22730 | MariaDB 저장소의 필터 SQL 인젝션 | 1.0.4, 1.1.3 |
| CVE-2026-22743 | Neo4j 저장소에서 필터 키에 사용자 입력 사용 | 1.0.5, 1.1.4 |
| CVE-2026-22744 | Redis 저장소의 TAG 필터 인젝션 | 1.0.5, 1.1.4 |
| CVE-2026-40967 | 여러 저장소에서 필터에 사용자 입력 사용 | 1.0.6, 1.1.5 |
| CVE-2026-40966 | `VectorStoreChatMemoryAdvisor`의 대화 격리 우회 | 1.0.6, 1.1.5 |
| CVE-2026-41705 | Milvus 저장소에서 삭제할 문서 ID에 사용자 입력 사용 | 1.0.7, 1.1.6 |
| CVE-2026-41712 | 대화 ID 누락 시 사용자 간 대화 공유 | 1.0.7, 1.1.6 |
| CVE-2026-41713 | `PromptChatMemoryAdvisor`의 메모리 오염 | 1.0.7, 1.1.6 |
| CVE-2026-59369 | Typesense 저장소의 필터 값 인젝션 | 2.0.3 (1.0.11, 1.1.10, 2.0.2.1은 유료 지원) |
| CVE-2026-59415 | Typesense 저장소에서 삭제할 문서 ID 인젝션 | 2.0.3 (유료 지원 버전은 위와 같음) |
| CVE-2026-123884 | Oracle 저장소에 동시에 쓸 때 문서의 메타데이터가 서로 섞임. 회사 필터가 있어도 격리가 깨질 수 있음 | 2.0.4, 2.1.1 (1.x는 유료 지원) |
| CVE-2026-123888 | Redis 저장소의 `searchByText`가 특정 검색어 두 가지에서 필터를 건너뜀 | 2.0.4, 2.1.1 |

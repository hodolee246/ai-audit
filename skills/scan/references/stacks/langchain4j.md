# LangChain4j 점검 (Java, Kotlin)

기준: LangChain4j 공식 문서, 최신 버전 1.25.1, 2026-12-29 확인. 기능별 도입 버전은 확인하지 못했다. 프로젝트 버전이 낮으면 해당 API가 실제로 있는지 의존성에서 확인한 뒤 수정 방법으로 제안한다.

Spring 프로젝트에서 `@Tool`을 찾았다면 `import`로 구분한다. `dev.langchain4j`면 이 문서를, `org.springframework.ai`면 `spring-ai.md`를 따른다.

## 도구 권한 (AI-01)

| 코드 | 판정 |
|---|---|
| `@Tool` 메서드가 `userId`를 일반 인자로 받음 | 결함 후보. 모델이 값을 정한다. |
| `InvocationParameters`에서 사용자 ID를 꺼냄 | 정상. 모델에 전달되지 않는 값이다. 넣는 쪽이 로그인 정보인지 확인한다. |

## 승인 (AI-03)

- `@Tool(requiresApproval = true)` 또는 `ToolCallPolicy`로 승인을 요구하는지 본다. 공식 문서가 **실험적 기능**으로 표시하므로 수정 방법으로 제안할 때 함께 알린다.
- **Quarkus에서는 적용되지 않는다.** Quarkus LangChain4j 확장을 쓰면 `requiresApproval = true`가 있어도 승인 없이 실행된다고 문서에 명시돼 있다. 표시만 믿고 있으면 결함이다. 빌드 파일에서 확장의 버전을 확인하지 못했으면 `의심`으로 판정하고, 그 버전의 승인 지원 여부를 `확인하지 못한 부분`에 적는다. 이체나 발송의 구현이 저장소에 없으면 실제로 실행된다고 단정하지 않는다.
- 모델 제공사 서버에서 실행되는 도구(내장 웹 검색 등)는 이 승인 대상이 아니다.

## 대화 격리 (AI-04)

- `chatMemoryProvider`를 쓰는데 메서드에 `@MemoryId` 인자가 없으면 ID가 `"default"`가 되어 모든 사용자가 대화를 공유한다.
- `.chatMemory(...)`로 메모리 하나를 지정한 AI 서비스를 싱글턴 빈으로 쓰면 역시 모든 사용자가 공유한다.
- `@MemoryId`에 들어가는 값이 요청에서 바로 오고 소유자 확인이 없으면 결함이다.

## 벡터 검색 (AI-05)

- `EmbeddingStoreContentRetriever`에 `filter(...)`나 `dynamicFilter(...)`가 있는지 본다.
- 둘은 합쳐지지 않는다. **마지막에 설정한 하나만** 적용된다. 회사 필터를 `filter(...)`로 넣고 뒤에 `dynamicFilter(...)`를 붙였다면 회사 필터가 사라진다.
- 모델이 필터를 만들게 하면 생성에 실패했을 때 `null`이 되어 **필터 없이 전체를 검색**할 수 있다. 사용자 조건을 코드에서 따로 만들고 `and(...)`로 합치는지 확인한다.

## MCP와 가드레일 (AI-09, AI-02)

- `McpToolProvider`에 `filterToolNames(...)`나 `filter(...)`가 없으면 서버의 모든 도구가 등록된다.
- 입력·출력 가드레일은 위험을 줄이는 장치다. 가드레일이 있다는 이유로 AI-01이나 AI-03의 결함을 제외하지 않는다.
- Quarkus에서는 `AiServices.builder(...)`로 만든 서비스에 문서의 도구 가드레일이 아직 적용되지 않는다.

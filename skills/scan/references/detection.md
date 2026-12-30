# AI 기능 탐지

빌드 파일 → 설정 파일 → 소스 순서로 찾는다. `node_modules`, `build`, `target`, `dist`, `.venv`, `.git`은 제외한다.

## 1. 빌드 파일에서 기술과 버전 확인

| 파일 | 찾을 것 |
|---|---|
| `pom.xml`, `build.gradle`, `build.gradle.kts`, `gradle/libs.versions.toml`, `gradle.properties` | `spring-ai`, `langchain4j`, `openai-java`, `anthropic-java`, `google-genai` |
| `package.json`과 잠금 파일 | `ai`, `@ai-sdk/*`, `langchain`, `@langchain/*`, `openai`, `@anthropic-ai/sdk`, `@google/genai`, `@modelcontextprotocol/sdk` |
| `pyproject.toml`, `requirements*.txt`, `uv.lock`, `poetry.lock` | `langchain`, `langgraph`, `llama-index`, `openai`, `anthropic`, `google-genai`, `mcp`, `fastmcp` |

- Spring AI 버전은 `spring-ai-bom` 또는 `springAiVersion` 같은 변수에 있는 경우가 많다. 변수라면 정의된 곳까지 찾아간다.
- 범위 지정(`^1.2.0`, `>=1.0`)만 있으면 잠금 파일의 실제 버전을 쓴다. 잠금 파일도 없으면 버전을 `불명`으로 적고, 버전에 따라 달라지는 항목은 `의심`까지만 판정한다.

## 2. 설정 파일

`application*.yml`, `application*.properties`, `.env.example`, `docker-compose*.yml`, `.mcp.json`에서 `spring.ai`, `langchain4j`, `OPENAI`, `ANTHROPIC`, `GEMINI`, `mcp`, 모델 이름을 찾는다. `.env`처럼 실제 비밀값이 든 파일은 열지 말고 존재 여부와 `.gitignore` 등록 여부만 확인한다.

## 3. 소스에서 시작점 찾기

아래 검색식은 후보를 찾는 용도다. 검색에 걸린 것만으로 결함이라고 하지 않는다.

| 기술 | 검색식 |
|---|---|
| Spring AI | `ChatClient\|ChatModel\|@Tool\b\|@McpTool\|ToolCallback\|VectorStore\|QuestionAnswerAdvisor\|RetrievalAugmentationAdvisor\|MemoryAdvisor\|SessionAdvisors\|SemanticCache` |
| LangChain4j | `AiServices\|@AiService\|@Tool\b\|@MemoryId\|EmbeddingStoreContentRetriever\|McpToolProvider\|ToolProvider` |
| LangChain·LangGraph | `create_agent\|createAgent\|@tool\b\|StateGraph\|as_retriever\|similarity_search\|thread_id` |
| Node.js | `generateText\|streamText\|ToolLoopAgent\|chat\.completions\.create\|responses\.create\|messages\.create` |
| Python | `chat\.completions\.create\|responses\.create\|messages\.create\|@mcp\.tool\|FastMCP` |
| SDK 없이 직접 호출 | `api\.openai\.com\|api\.anthropic\.com\|generativelanguage\.googleapis\.com` |

Kotlin은 같은 라이브러리를 쓰지만 문법이 다르다. 검색할 때 아래 차이를 감안한다.

- 메서드가 `fun 이름(인자: 타입): 반환타입` 형태다. `@Tool` 다음 줄의 `fun`을 확인한다.
- 문자열 템플릿 `"tenant == '$tenantId'"`는 Java의 `+` 연결과 같은 문자열 결합이다.
- 람다가 `.advisors { it.param(...) }`처럼 괄호 밖에 온다.
- `object`, 최상위 함수, 확장 함수에 AI 호출이나 권한 검사가 있을 수 있다.

## 4. 놓치기 쉬운 곳

- 프롬프트가 `resources/prompts/*.st`, `*.txt`, `*.md`, DB에 따로 있는 경우
- 배치, 메시지 큐 소비자, 스케줄러에서 AI를 호출하는 경우. 로그인 사용자가 없어 권한 기준이 다르다.
- 공통 `ChatClient` 빈이나 팩토리에서 도구가 기본 등록되는 경우. 이 설정은 그 빈을 쓰는 모든 기능에 적용된다.
- 테스트 코드와 예제 코드. 운영에 배포되지 않으면 발견에서 제외한다.

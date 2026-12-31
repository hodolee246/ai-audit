# AI 기능 탐지

빌드 파일 → 설정 파일 → 소스 순서로 찾는다. `node_modules`, `build`, `target`, `dist`, `.venv`, `.git`은 제외한다. 라이브러리 캐시(`.uv-cache*`, `site-packages`)와 작업 사본(`.worktrees`)도 제외한다. 같은 코드가 중복으로 나온다.

**빌드 파일에 AI 라이브러리가 없어도 AI 기능이 있을 수 있다.** HTTP로 모델 API나 별도의 AI 서버를 부르는 백엔드가 그렇다. 세 단계를 모두 확인하고, 아무것도 없으면 6번까지 확인한 뒤에만 "AI 기능 없음"으로 끝낸다.

## 1. 빌드 파일에서 기술과 버전 확인

| 파일 | 찾을 것 |
|---|---|
| `pom.xml`, `build.gradle`, `build.gradle.kts`, `gradle/libs.versions.toml`, `gradle.properties` | `spring-ai`, `langchain4j`, `openai-java`, `anthropic-java`, `google-genai` |
| `package.json`과 잠금 파일 | `ai`, `@ai-sdk/*`, `langchain`, `@langchain/*`, `openai`, `@anthropic-ai/sdk`, `@google/genai`, `@modelcontextprotocol/sdk` |
| `pyproject.toml`, `requirements*.txt`, `uv.lock`, `poetry.lock` | `langchain`, `langgraph`, `llama-index`, `openai`, `anthropic`, `google-genai`, `mcp`, `fastmcp`, `fastapi-mcp` |

- Spring AI 버전은 `spring-ai-bom` 또는 `springAiVersion` 같은 변수에 있는 경우가 많다. 변수라면 정의된 곳까지 찾아간다.
- 범위 지정(`^1.2.0`, `>=1.0`)만 있으면 잠금 파일의 실제 버전을 쓴다. 잠금 파일도 없으면 버전을 `불명`으로 적고, 버전에 따라 달라지는 항목은 `의심`까지만 판정한다.

## 2. 설정 파일

`application*.yml`, `application*.properties`, `.env.example`, `docker-compose*.yml`, `.mcp.json`에서 `spring.ai`, `langchain4j`, `OPENAI`, `ANTHROPIC`, `GEMINI`, `OPENROUTER`, `mcp`, 모델 이름을 찾는다. `llm`, `ai`, `gateway`, `chatbot`이 들어간 주소 설정도 찾는다. 별도의 AI 서버를 부른다는 뜻이다. 설정 이름을 찾았으면 그 값을 읽어 쓰는 클래스까지 따라간다.

설정 파일에는 비밀번호가 직접 적힌 경우가 있다. 먼저 파일 이름만 검색하고, 필요한 부분만 읽는다. `.env`처럼 실제 비밀값이 든 파일은 열지 말고 존재 여부와 `.gitignore` 등록 여부만 확인한다.

## 3. 소스에서 시작점 찾기

아래 검색식은 후보를 찾는 용도다. 검색에 걸린 것만으로 결함이라고 하지 않는다.

| 기술 | 검색식 |
|---|---|
| Spring AI | `ChatClient\|ChatModel\|@Tool\b\|@McpTool\|@McpResource\|@McpPrompt\|ToolCallback\|VectorStore\|QuestionAnswerAdvisor\|RetrievalAugmentationAdvisor\|MemoryAdvisor\|SessionAdvisors\|SemanticCache` |
| LangChain4j | `AiServices\|@AiService\|@Tool\b\|@MemoryId\|EmbeddingStoreContentRetriever\|McpToolProvider\|ToolProvider` |
| LangChain·LangGraph | `create_agent\|createAgent\|create_react_agent\|createReactAgent\|AgentExecutor\|@tool\b\|StateGraph\|ToolNode\|bind_tools\|bindTools\|with_structured_output\|init_chat_model\|as_retriever\|similarity_search\|thread_id` |
| LangChain 모델 객체 | `ChatOpenAI\|AzureChatOpenAI\|ChatAnthropic\|ChatGoogleGenerativeAI\|ChatVertexAI\|ChatBedrock\|ChatLiteLLM\|ChatOllama` |
| Node.js | `generateText\|streamText\|ToolLoopAgent\|chat\.completions\.create\|responses\.create\|messages\.create` |
| Python | `chat\.completions\.create\|responses\.create\|messages\.create\|@mcp\.tool\|FastMCP` |
| MCP 서버 | `FastApiMCP\|fastapi_mcp\|FastMCP\|MCPServer\|McpServer\|@mcp\.(tool\|resource\|prompt)\|mount_http\|StreamableHTTPSessionManager\|registerTool\|registerResource\|registerPrompt` |
| MCP 클라이언트 | `MCPAdapter\|MultiServerMCPClient\|ClientSession\|call_tool\|callTool\|tools/call\|tools/list\|mcp-session-id` |
| 벡터·그래프 DB 직접 호출 | `QdrantClient\|query_points\|pinecone\|MilvusClient\|chromadb\|neo4j_graphrag\|knn` |
| SDK 없이 HTTP로 직접 호출 | `api\.openai\.com\|openai\.azure\.com\|api\.anthropic\.com\|generativelanguage\.googleapis\.com\|openrouter\.ai\|bedrock-runtime\|/chat/completions\|/v1/responses\|/v1/messages\|tool_calls` |

HTTP로 직접 호출하는 코드는 `RestClient`, `WebClient`, `RestTemplate`, `HttpClient`, `FeignClient`, `httpx`, `requests`, `fetch` 근처에 있다. 이 이름만으로 찾으면 일반 API까지 모두 걸리므로, 위 검색식이나 2번에서 찾은 설정 이름과 함께 나오는 곳을 본다.

검색 결과는 상한까지만 나올 수 있다. 결과 수가 상한과 같거나 잘렸다는 안내가 있으면 전부 본 것이 아니므로 폴더별로 나눠 다시 찾는다. 파일 이름만 먼저 모두 모은 뒤 여는 편이 놓치는 것이 적다.

Kotlin은 같은 라이브러리를 쓰지만 문법이 다르다. 검색할 때 아래 차이를 감안한다.

- 메서드가 `fun 이름(인자: 타입): 반환타입` 형태다. `@Tool` 다음 줄의 `fun`을 확인한다.
- 문자열 템플릿 `"tenant == '$tenantId'"`는 Java의 `+` 연결과 같은 문자열 결합이다.
- 람다가 `.advisors { it.param(...) }`처럼 괄호 밖에 온다.
- `object`, 최상위 함수, 확장 함수에 AI 호출이나 권한 검사가 있을 수 있다.

## 4. 위험한 처리에서 거꾸로 찾기

도구 선언에서 출발하면 도구가 많은 서비스에서 뒤쪽 도구를 대충 보게 된다. 그래서 피해가 생기는 처리를 먼저 모두 찾고, 그 함수를 **어느 도구나 AI 출력이 부르는지** 거꾸로 따라간다. 위험한 처리는 몇 군데에 모여 있어서 도구를 하나씩 여는 것보다 빠르다.

| 처리 | 검색식 |
|---|---|
| SQL 조립 | `read_sql\|\.execute\(\|executemany\|createNativeQuery\|createQuery\|JdbcTemplate\|JdbcClient\|queryRawUnsafe\|\.raw\(\|\.query\(` |
| 명령·코드 실행 | `subprocess\|os\.system\|shell=True\|child_process\|\bexec\(\|\beval\(\|ProcessBuilder\|Runtime\.getRuntime` |
| 외부 주소 접속 | `requests\.\|httpx\|aiohttp\|urlopen\|fetch\(\|axios\|RestTemplate\|RestClient\|WebClient` |
| 파일 읽기·쓰기 | `open\(\|read_excel\|read_csv\|Path\(\|readFile\|writeFile\|Files\.\|FileResponse\|sendFile` |
| 화면 출력 | `innerHTML\|dangerouslySetInnerHTML\|v-html\|th:utext\|unsafe_allow_html` |
| 발송·변경 요청 | `send_mail\|sendMail\|\.post\(\|\.put\(\|\.patch\(\|\.delete\(` |

- 걸린 줄에서 문장이나 주소를 만드는 부분까지 올라가 본다. 값 바인딩을 쓰는지, 열 이름, 정렬 기준, 연산자처럼 바인딩할 수 없는 자리에 모델이 정한 값이 들어가는지 확인한다.
- 부르는 쪽을 따라가 도구나 AI 출력에 닿으면 점검 대상이고, 닿지 않으면 뺀다.

## 5. 놓치기 쉬운 곳

- 모델을 부르지 않고 도구만 제공하는 MCP 서버. 그 자체가 AI 기능이다. "AI 기능 없음"으로 끝내지 말고 `stacks/mcp-server.md`를 따른다.
- 프롬프트가 `resources/prompts/*.st`, `*.txt`, `*.md`, DB에 따로 있는 경우
- 배치, 메시지 큐 소비자, 스케줄러에서 AI를 호출하는 경우. 로그인 사용자가 없어 권한 기준이 다르다.
- 공통 `ChatClient` 빈이나 팩토리에서 도구가 기본 등록되는 경우. 이 설정은 그 빈을 쓰는 모든 기능에 적용된다.
- 테스트, 예제, 노트북, 모델 평가용 코드(`tests`, `examples`, `notebooks`, `evaluation`). 운영에 배포되지 않으면 발견에서 제외한다.
- `legacy`, `v1`처럼 예전 코드로 보이는 폴더. 이름만 보고 빼지 말고 라우터 등록과 `import`를 확인한다. 연결되어 있으면 점검하고, 연결되지 않았으면 제외했다고 `범위`에 적는다.
- 저장소가 역할별로 나뉜 경우. 로그인 확인은 백엔드에, 도구 실행은 AI 서버에 있으면 한쪽만 봐서는 권한 검사가 있는지 알 수 없다. `stacks/split-services.md`를 따른다.

## 6. "AI 기능 없음"으로 끝내기 전에

위 검색에서 아무것도 나오지 않으면 두 가지를 더 확인한다.

1. 소스에서 `prompt`, `프롬프트`, `chatbot`, `챗봇`, `LLM`, `embedding`을 대소문자 구분 없이 찾는다. 주석과 화면 문구에만 있으면 AI 기능이 아니다.
2. 외부로 요청을 보내는 클래스 가운데 이름이나 주소 설정에 `ai`, `llm`, `chat`, `gateway`가 들어간 것을 열어 본다.

읽기 거절·누락·검색 중단은 해당 경로와 사유를 기록한다. 지정한 범위를 끝까지 읽었을 때만 확인한 빌드 파일, 설정 파일, 검색한 폴더와 함께 미발견으로 종료한다. 일부만 조사했으면 `부분`, 아무 범위도 조사하지 못했으면 `실패`다.

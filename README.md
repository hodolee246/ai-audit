# ai-audit

서비스 코드에서 AI(LLM) 기능을 찾아 취약점을 점검하고, 한국어 표 리포트를 Claude Docs 문서로 만드는 Claude Code 플러그인입니다. 코드는 읽기만 하고 수정하지 않습니다.

"프롬프트에 금지 문구가 있는가"가 아니라 "AI가 속았을 때 **코드가 막아 주는가**"를 봅니다. 외부 입력이 AI를 거쳐 어떤 기능과 데이터까지 닿는지 코드로 추적합니다.

## 설치

Claude Code에서 차례로 입력합니다.

```text
/plugin marketplace add hodolee246/claude-ai-audit
/plugin install ai-audit@hodolee246
/reload-plugins
```

리포트를 문서로 받으려면 claude.ai의 커넥터 설정에서 Claude Docs를 연결하세요. 연결하지 않아도 점검은 되며, 결과가 채팅에 출력됩니다.

## 사용

| 입력 | 결과 |
|---|---|
| `/ai-audit:scan` | 현재 프로젝트 전체를 점검하고 Claude Docs 문서로 작성 |
| `/ai-audit:scan backend/chat` | 지정한 경로만 점검 |
| `/ai-audit:scan --chat` | 문서를 만들지 않고 채팅에만 출력 |

명령어 대신 말로 요청해도 됩니다.

- "이 챗봇 코드에 보안 문제가 있는지 봐줘"
- "RAG 검색에서 다른 회사 문서가 보일 수 있는지 확인해줘. 문서는 만들지 말고 채팅으로 알려줘"
- "메일을 읽고 답장하는 에이전트인데 프롬프트 인젝션이 되는지 점검해줘"

리포트는 이런 표로 나옵니다. 아래는 형식을 보여 주는 예시입니다.

| 번호 | 심각도 | 판정 | 문제 | 피해 | 위치 | OWASP 2026 |
|---|---|---|---|---|---|---|
| 1 | 긴급 | 확인됨 | 주문 조회 도구가 주문 소유자를 확인하지 않음 | 로그인한 사용자가 채팅으로 다른 사람의 주문을 볼 수 있음 | `OrderTools.java:42` | LLM03 |

표를 읽는 방법과 다음에 할 일은 [사용 가이드](docs/guide.md)에 있습니다.

## 지원 대상

| 언어 | 기술 |
|---|---|
| Java, Kotlin | Spring AI, LangChain4j |
| Python | LangChain, LangGraph, 모델 SDK 직접 호출 |
| Node.js | LangChain, LangGraph, Vercel AI SDK, 모델 SDK 직접 호출 |

## 점검 항목

[OWASP Top 10 for LLM Applications 2026](https://genai.owasp.org/llm-top-10/) 번호를 함께 표시합니다.

| 항목 | OWASP 2026 |
|---|---|
| AI 도구의 권한 검사 누락 | LLM03 |
| 메일, 문서, 웹페이지를 통한 간접 프롬프트 인젝션 | LLM01 |
| 발송, 삭제, 결제를 승인 없이 실행 | LLM03 |
| 대화, 메모리, 캐시가 사용자끼리 섞임 | LLM02 |
| 벡터 검색 격리와 검색 필터 조작 | LLM09 |
| AI 출력을 SQL, HTML, 명령으로 그대로 사용 | LLM10 |
| 비밀정보와 숨은 지시문 노출 | LLM02, LLM08 |
| 비용과 반복 횟수 제한 없음 | LLM06 |
| MCP와 외부 도구 연결 | LLM03, LLM04 |
| 로그에 대화 내용이나 개인정보 노출 | LLM02 |
| 알려진 취약 버전 사용 | LLM04 |

## 플러그인이 하는 일과 하지 않는 일

| 구분 | 내용 |
|---|---|
| 읽는 것 | 점검을 요청한 프로젝트의 파일 |
| 보내는 것 | 리포트를 사용자의 Claude Docs 커넥터로 claude.ai에 저장. **기본 동작**이며 `--chat`을 붙이면 보내지 않음 |
| 실행하는 것 | 없음. 대상 코드를 빌드하거나 실행하지 않고, 대상 서비스에 요청을 보내지 않음 |
| 포함하지 않은 것 | 훅, MCP 서버, 패키지 설치, 점검할 때 실행되는 스크립트 |

- 취약점 목록을 외부에 저장하면 안 되는 프로젝트라면 `--chat`을 붙이세요.
- Claude가 코드를 읽으므로, 읽은 코드는 평소 Claude Code를 쓸 때와 같은 방식으로 모델에 전달됩니다.
- `evals/`에는 시험용으로 **일부러 취약하게 만든 예제 코드**가 있습니다. 점검을 방해하는 주석도 시험을 위해 넣은 것입니다. 플러그인을 사용할 때는 읽거나 실행하지 않습니다.

자세한 내용은 [개인정보 처리 안내](PRIVACY.md)에 있습니다.

## 한계

- 코드를 읽어서 판단하며 실제 공격은 실행하지 않습니다. 발견이 없어도 안전하다는 뜻은 아닙니다.
- AI 답변 내용이 사실인지(허위정보, LLM07)는 점검하지 않습니다.
- 게이트웨이나 인프라 설정처럼 저장소 밖에 있는 방어는 확인할 수 없습니다. 리포트의 `확인하지 못한 부분`에 표시합니다.
- 직접 만든 작은 예제로만 시험했습니다. 실제 서비스 코드의 탐지율은 측정하지 않았습니다. 결과는 [측정 결과](docs/evaluation.md)에 있습니다.
- 알려진 취약 버전 목록은 2026-12-29에 확인한 일부입니다. 의존성 취약점 검사 도구를 대신하지 않습니다.

## 문제 해결

| 증상 | 해결 방법 |
|---|---|
| `/ai-audit:scan`이 보이지 않음 | `/reload-plugins`를 실행하거나 새 세션을 시작합니다 |
| 저장소를 추가할 때 SSH 인증 오류가 남 | `/plugin marketplace add https://github.com/hodolee246/claude-ai-audit.git`으로 추가합니다 |
| 문서 대신 채팅에 출력됨 | claude.ai 커넥터 설정에서 Claude Docs 연결을 확인합니다 |
| AI 기능이 없다고 나옴 | AI 코드가 있는 경로를 직접 지정합니다. 예: `/ai-audit:scan backend/chat` |
| 결과가 틀린 것 같음 | "3번 발견을 다시 검증해줘"라고 요청합니다. 그래도 틀리면 [이슈](https://github.com/hodolee246/claude-ai-audit/issues)로 알려주세요 |

## 문서

- [사용 가이드](docs/guide.md)
- [측정 결과](docs/evaluation.md)
- [기여 가이드](CONTRIBUTING.md)
- [개인정보 처리 안내](PRIVACY.md)
- [보안 정책](SECURITY.md)
- [변경 이력](CHANGELOG.md)

## 문의

질문과 오류 신고는 [GitHub 이슈](https://github.com/hodolee246/claude-ai-audit/issues)에 남겨주세요. 이슈는 공개되므로 점검한 회사 코드, 리포트 원문, 비밀값은 올리지 마세요.

## 라이선스

[MIT](LICENSE)

이 플러그인은 개인이 만든 것이며 Anthropic이나 OWASP의 공식 제품이 아닙니다.

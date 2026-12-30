# Node.js·Python 점검 (AI SDK, 모델 SDK 직접 호출)

기준: Vercel AI SDK 공식 문서, `ai` 최신 버전 7.1.22, 2026-12-29 확인. 모델 회사 SDK(OpenAI, Anthropic, Google)는 버전별 세부 동작을 확인하지 않았으므로 원칙으로 판단하고, 확인하지 않은 API를 수정 방법으로 제안하지 않는다.

## Vercel AI SDK

| 항목 | 볼 것 | ID |
|---|---|---|
| 도구 권한 | `execute`가 모델이 만든 입력의 `userId`를 믿는지 본다. 서버 값은 `toolsContext`로 넣거나, 요청 처리 함수 안에서 도구를 만들어 로그인 정보를 직접 참조한다. | AI-01 |
| 승인 | `execute`가 있는 도구는 **기본적으로 자동 실행**된다. 변경·발송 도구가 `toolApproval`에 `'user-approval'`로 있는지 본다. 도구에 붙이는 `needsApproval`은 예전 방식이지만 아직 동작하므로 결함이 아니다. | AI-03 |
| 반복 제한 | `generateText`와 `streamText`의 기본값은 1단계다. `stopWhen`에 직접 만든 조건이 있으면 반드시 끝나는지 확인한다. | AI-08 |
| 화면이 보낸 대화 기록 | 화면에서 받은 `messages`를 그대로 모델에 넘기면 사용자가 이전 답변이나 도구 결과를 위조할 수 있다. 서버가 저장한 기록을 쓰거나 검증하는지 본다. | AI-02 |

## 모델 SDK 직접 호출

프레임워크가 해 주는 일이 없으므로 도구 실행 코드가 곧 보안 경계다. 모델 응답에서 도구 이름과 인자를 꺼내 실행하는 부분을 찾는다.

- **실행 함수 찾기:** 도구 이름을 허용 목록에서 찾는지 본다. `globals()[name]`, `getattr(module, name)`, `handlers[name]`처럼 이름으로 바로 실행하면 의도하지 않은 함수가 호출될 수 있다.
- **인자 검증:** JSON을 읽은 뒤 형식과 범위를 확인하는지 본다. 형식이 맞아도 권한은 따로 확인해야 한다.
- **반복 제한:** `while True`나 `while (response.tool_calls)`에 최대 횟수가 있는지 본다.
- **역할 구분:** 사용자 입력이나 외부 문서를 시스템 메시지 문자열에 결합하는지 본다. 단독으로는 `보통` 이하이고, 도구나 민감한 데이터가 있을 때 심각도가 올라간다.

## 출력 처리 (AI-06)

| 언어 | 위험한 사용 |
|---|---|
| Node.js | `eval`, `new Function`, `child_process.exec`, 문자열로 만든 SQL, `innerHTML`, `dangerouslySetInnerHTML`, `v-html` |
| Python | `eval`, `exec`, `subprocess`의 `shell=True`, `pickle.loads`, f-string으로 만든 SQL, `mark_safe`, Jinja2의 `\|safe` |

마크다운 렌더러는 설정에 따라 HTML과 외부 이미지를 허용한다. 렌더러 설정을 열어 보고 판단한다. 외부 이미지가 자동으로 로딩되면 AI-02의 유출 경로가 된다.

모델이 정한 URL로 서버가 요청을 보내면, 내부망 주소와 클라우드 메타데이터 주소를 막는지 확인한다.

## 비밀정보 (AI-07)

- `NEXT_PUBLIC_`, `VITE_`, `REACT_APP_`으로 시작하는 환경 변수는 브라우저 코드에 포함된다. 모델 API 키가 이 이름이면 결함이다.
- 브라우저에서 모델 API를 직접 호출하면 키가 노출된다.

## MCP 서버 (AI-09)

- HTTP로 여는 MCP 서버에 인증이 있는지, `0.0.0.0`으로 열려 있는지 본다.
- 도구 함수에도 AI-01을 똑같이 적용한다. 인증이 있어도 호출한 사용자의 데이터인지 확인해야 한다.

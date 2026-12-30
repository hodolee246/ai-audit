# 변경 이력

## 0.2.1 (2026-12-30)

- 리포트에 `OWASP 번호별 결과` 표 추가. LLM01부터 LLM10까지 뜻과 이번 점검에서 나온 문제를 함께 표시
- [OWASP 번호 쉬운 설명](docs/owasp-2026.md) 문서 추가
- LLM Top 10에 맞는 번호가 없는 결함은 `해당 번호 없음(SSRF)`처럼 일반 이름으로 표시
- 경로를 여러 개 지정해 백엔드와 AI 서버를 함께 점검하는 방법 추가
- AI 서버가 따로 있는 구조, HTTP 직접 호출, MCP 접속, 직접 조립한 LangGraph의 점검 기준 추가
- MCP 서버 점검 기준 추가. 모델을 부르는 코드가 없어도 점검 대상으로 봄
- 서버 하나에 MCP가 여러 개 있으면 모두 나열하고, 토큰, 도구, 원래 API, 고객 데이터가 서로 섞이는지 확인
- README의 OWASP 링크가 2025년판 목록으로 연결되던 문제 수정
- 시험용 예제 3개 추가(총 9개)

## 0.2.0 (2026-12-30)

첫 공개 버전입니다.

- 서비스 코드에서 AI 기능을 찾아 취약점을 점검하는 `/ai-audit:scan` 스킬
- Spring AI, LangChain4j, LangChain, LangGraph, Vercel AI SDK, 모델 SDK 직접 호출 지원
- 한국어 표 리포트를 Claude Docs 문서로 작성. `--chat`을 붙이면 채팅에만 출력
- OWASP Top 10 for LLM Applications 2026 번호 표시
- 시험용 예제 6개와 채점 기준

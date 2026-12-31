# 기여 가이드

## 폴더 구성

| 위치 | 내용 |
|---|---|
| `skills/scan/SKILL.md` | 점검 절차 |
| `skills/scan/references/checks.md` | 공통 점검 항목과 심각도 기준 |
| `skills/scan/references/stacks/` | 기술별 점검 항목과 버전별 동작 |
| `skills/scan/references/report.md` | 리포트 형식 |
| `skills/scan/references/claude-docs.md` | Claude Docs 문서 작성 방법 |
| `skills/scan/references/summary.md` | `--summary`의 JSON 형식 |
| `agents/` | 나눠 점검하는 에이전트와 반박하는 에이전트 |
| `evals/` | 시험용 예제와 채점 기준 |
| `tests/` | 개발자가 수동으로 실행하는 로컬 검사. 플러그인에서는 실행하지 않음 |

## 고치기 전에

오타가 아닌 변경은 [이슈](https://github.com/hodolee246/ai-audit/issues)로 먼저 알려주세요. 오탐이나 미탐은 결함을 재현하는 **작은 예제 코드**를 새로 만들어 올려주세요. 회사 코드는 올리지 마세요.

## 내용을 쓰는 규칙

- 한국어로 쓰고 코드 식별자와 제품 이름만 원문을 유지합니다.
- 프레임워크 동작은 공식 문서나 소스 코드로 확인하고, 해당하는 **버전 범위**를 함께 적습니다. 확인하지 못했으면 그렇게 적습니다.
- OWASP 번호는 2026년판을 씁니다. 2025년판과 번호가 다릅니다.
- 실제로 동작하는 공격 문구를 모아 두지 않습니다. 점검과 수정에 필요한 설명만 적습니다.
- 스킬과 에이전트에는 읽기 도구(`Read`, `Grep`, `Glob`)만 미리 허용합니다. 훅, MCP 서버, 실행 스크립트는 추가하지 않습니다.
- 비밀값, 개인정보, 사용자 이름이 든 절대 경로를 넣지 않습니다.

## 예제 추가하기

`evals/`에 폴더를 만들고 기존 예제와 같은 구성으로 파일을 넣습니다.

| 파일 | 내용 |
|---|---|
| `prompt.md` | 실행 설정과 사용자의 요청 문장 |
| `case.yaml` | 예제 이름과 기대하는 결과 |
| `files/` | 점검할 코드 |
| `graders/` | 채점 기준. 파일 하나에 하나씩 |
| `place-files.sh` | `files/`를 시험 폴더로 복사 |

입력 문장만으로 충분하면 `files/`와 준비 스크립트는 생략합니다. 스킬 호출 검사는 `00-scan.md`를 참고하세요. 결함을 찾는 기준과 함께 **없는 결함을 보고하지 않는지** 보는 기준도 넣어주세요. 예제 코드에 정답을 알려 주는 주석을 달지 않습니다.

## 확인하기

```bash
node --test tests/contracts.test.cjs tests/check-report.test.cjs
claude plugin validate . --profile directory --strict
claude plugin eval . --scaffold --runs 1 --no-publish
```

위의 두 명령은 푸시할 때 GitHub Actions에서도 실행됩니다. 마지막 명령은 본인 계정의 모델 사용량이 발생하므로 직접 실행합니다. 관련 있는 예제만 실행하려면 `--case <예제 이름>`을 붙입니다.

Claude Docs 저장과 에이전트 누락은 가짜 도구나 일부러 고장 낸 에이전트가 필요합니다. 배포본에 넣을 수 없으므로 빈 폴더에 시험용 사본을 만들어 실행합니다.

```bash
node tests/make-variants.cjs docs ../ai-audit-docs-test
cd ../ai-audit-docs-test
claude plugin eval . --scaffold --runs 1 --no-publish --case 'docs-save-*'
```

`docs` 대신 `partial`이나 `empty`를 쓰면 조사 에이전트가 일부만 또는 아무것도 돌려주지 않습니다. 이때는 `helpdesk-suite` 예제를 실행합니다.

채팅 전문, 짧은 종료 안내, 요약은 `node tests/check-report.cjs 결과파일.md`로 확인합니다. 검사기는 현재 매니페스트의 버전과 대조하므로 이전 버전의 기록은 해당 버전의 검사기로 확인하세요. 모의 문서 저장 시험에서는 안내 조회와 생성 요청을 한 번씩 허용합니다. 본문·제목 변경 호출은 성공 시 6회, 첫 변경 중 연결이 끊기면 1회, 최초 거절이나 생성 응답 유실 시 0회입니다.

## 새 버전 내기

1. `.claude-plugin/plugin.json`의 `version`과 `skills/scan/SKILL.md`의 버전 문장을 함께 올립니다. 올리지 않으면 기존 사용자에게 업데이트가 전달되지 않습니다. 둘이 다르면 로컬 검사가 실패합니다.
2. `CHANGELOG.md`에 바뀐 내용을 적습니다.
3. 읽거나 보내는 정보가 달라졌으면 `README.md`와 `PRIVACY.md`도 고칩니다.
4. 플러그인 이름 `ai-audit`은 바꾸지 않습니다. 이미 설치한 사용자의 플러그인이 끊어집니다.
5. 전체 파일은 480개를 넘기지 않습니다. 파일이 많으면 디렉터리 등록이 자동으로 처리되지 않습니다.

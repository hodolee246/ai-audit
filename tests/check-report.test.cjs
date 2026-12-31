// 리포트 검사기 자체의 회귀 검사. 정상 리포트 하나를 변형해 거절 여부를 확인한다.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const checkReport = require('./check-report.cjs');
const { checkShort, checkSummary } = checkReport;
const tool = 'ai-audit ' + require('../.claude-plugin/plugin.json').version;

const row1 = '| 1 | shop/AI-01/OrderTools.getOrder/owner | 긴급 | 확인됨 | 소유자 미확인 | 남의 주문 조회 | `OrderTools.java:42` | LLM03 과도한 권한 |';
const row2 = '| 2 | shop/AI-04/ChatController.chat/owner | 긴급 | 의심 | 대화 소유자 미확인 | 남의 대화 조회 | `ChatController.java:30` | LLM02 민감정보 노출 |';
const owasp = Array.from({ length: 10 }, (_, i) =>
  '| LLM' + String(i + 1).padStart(2, '0') + ' 이름 | 뜻 | ' + ({ 1: '**2번:** 남의 대화가 보임', 2: '**1번:** 남의 주문이 보임', 6: '점검하지 않음' }[i] ?? '발견되지 않음') + ' |').join('\n');
const valid = `# AI 취약점 점검 결과: shop

| 항목 | 내용 |
|---|---|
| 점검 ID | 2026-12-30-01 |
| 점검 도구 | ${tool} |
| 점검 상태 | 완료 |
| 누락 범위와 사유 | 없음 |
| 집계 범위 | 전체 |

| 심각도 | 확인됨 | 의심 | 코드로 확인 불가 | 합계 |
|---|---:|---:|---:|---:|
| 긴급 | 1 | 1 | 0 | 2 |
| 높음 | 0 | 0 | 0 | 0 |
| 보통 | 0 | 0 | 0 | 0 |
| 낮음 | 0 | 0 | 0 | 0 |

## 발견 사항

| 번호 | 결함 ID | 심각도 | 판정 | 문제 | 피해 | 위치 | OWASP 2026 |
|---|---|---|---|---|---|---|---|
${row1}
${row2}

## OWASP 번호별 결과

| 번호 | 뜻 | 이번 점검 결과 |
|---|---|---|
${owasp}

## AI 권한 지도

| AI 기능 | 읽는 외부 내용 | 쓸 수 있는 도구·데이터 | 권한 검사 | 실행 전 승인 | 출력 목적지 | 전달 필드 | 후속 동작 |
|---|---|---|---|---|---|---|---|
| 채팅 상담 | 본인 입력 | 주문 조회 | 없음 | 해당 없음 | 본인 화면 | 주문 상태 | 조회 표시 |

## 상세

### 1. 남의 주문 조회

- **원인:** 소유자 조건이 없음

### 2. 남의 대화 조회

- **원인:** 대화 소유자를 확인하지 않음

## 확인하지 못한 부분

| 항목 | 이유 | 확인할 곳 |
|---|---|---|
| 허위 정보(LLM07) | 점검 대상 아님 | 담당자 확인 |
`;

const change = (from, to) => {
  assert.ok(valid.includes(from), from);
  return valid.replace(from, to);
};

test('저장 응답 유실 뒤 채팅 전문에는 문서 전용 열을 허용하지 않는다', () => {
  const chat = '문서 저장 상태: 저장 여부 미확인\n\n' + valid;
  assert.equal(checkReport(chat).status, '완료');
  const document = chat
    .replace('OWASP 2026 |', 'OWASP 2026 | 조치 상태 |')
    .replace('|' + '---|'.repeat(8), '|' + '---|'.repeat(9))
    .replace(row1, row1 + ' 미조치 |')
    .replace(row2, row2 + ' 미조치 |');
  assert.throws(() => checkReport(document), /발견 표 형식/);
});

test('내부 도구와 외부 호출을 합산한 분모를 완료로 처리하지 않는다', () => {
  const chat = change('| 전체 |', '| 전체. 도구 2개 중 2개의 실행 코드 확인. 외부 2개는 호출 코드만 확인 |');
  assert.equal(checkReport(chat).status, '완료');
  assert.throws(() => checkReport(chat.replace('도구 2개 중', '도구 4개 중')), /도구 확인 수/);
});

test('결함 ID의 축약, 경로 추가, 호출식과 빈 구성 요소를 거부한다', () => {
  const original = 'shop/AI-01/OrderTools.getOrder/owner';
  for (const id of ['…/AI-01/OrderTools.getOrder/owner', '.../AI-01/OrderTools.getOrder/owner',
    'shop/AI-01/src/OrderTools.getOrder/owner', 'shop/AI-01/OrderTools.getOrder(id)/owner',
    'shop/AI-01//owner', 'shop/AI-01/ OrderTools.getOrder/owner']) {
    assert.throws(() => checkReport(change(original, id)), /결함 ID/, id);
  }
});

test('승인 화면 미확인 시 서버 응답과 사용자가 본 내용을 구분한다', () => {
  const chat = change('| 허위 정보(LLM07)', '| 승인 화면에 대상·금액이 보이는지 | 화면 코드 없음 | 앱 |\n| 허위 정보(LLM07)');
  const response = '승인 대기 응답에 금액이 없습니다. 화면 표시 여부는 미확인입니다.';
  assert.equal(checkReport(chat.replace('남의 주문 조회', response)).status, '완료');
  for (const claim of ['금액을 모른 채 승인할 수 있습니다.', '승인 화면에 금액이 표시되지 않습니다.']) {
    assert.throws(() => checkReport(chat.replace('남의 주문 조회', claim)), /미확인 승인 화면/);
  }
  assert.equal(checkReport(valid.replace('남의 주문 조회', '승인 화면에 금액이 표시되지 않습니다.')).status, '완료');
});

test('정상 리포트의 상태와 건수를 돌려준다', () => {
  assert.deepEqual(checkReport(valid), { status: '완료', findings: 2, features: 1 });
  assert.deepEqual(checkReport(valid.replaceAll('\n', '\r\n')), { status: '완료', findings: 2, features: 1 });
});

test('코드 블록 안의 표와 이스케이프한 구분자는 본문 표로 세지 않는다', () => {
  assert.equal(checkReport(valid + '\n```markdown\n| 번호 | 결함 ID |\n```\n').findings, 2);
  assert.throws(() => checkReport(valid + '\n```java\nimport'), /닫히지 않은/);
  assert.equal(checkReport(change('소유자 미확인 |', '소유자 \\| 미확인 |')).findings, 2);
});

test('OWASP 결과 칸은 맨 앞의 번호만 발견과 대조한다', () => {
  assert.equal(checkReport(change('| 발견되지 않음 |', '| 발견되지 않음(노출은 1~2번으로 분류) |')).findings, 2);
  assert.throws(() => checkReport(change('**1번:** 남의 주문이 보임', '발견되지 않음(1번 참고)')), /번호별 결과 불일치/);
  assert.throws(() => checkReport(change('**1번:**', '**1번, 1번:**')), /번호별 결과 불일치/);
  assert.throws(() => checkReport(change('**1번:**', '9'.repeat(10000))), /번호별 결과 불일치/);
  const both = valid.replace(row1, row1.replace('LLM03 과도한 권한', 'LLM03 과도한 권한, LLM02 민감정보 노출'));
  for (const cell of ['**1번, 2번:** 새어 나감', '**1, 2번:** 새어 나감']) assert.equal(checkReport(both.replace('**2번:** 남의 대화가 보임', cell)).findings, 2);
});

test('추가 표는 머리글이 겹쳐도 되지만 필수 표는 한 번만 나온다', () => {
  const extra = '\n| 정책 항목 | 확인한 동작 |\n|---|---|\n| 만료 | 거부 |\n';
  assert.equal(checkReport(valid + extra + extra).findings, 2);
  assert.throws(() => checkReport(valid + '\n| 번호 | 결함 ID |\n|---|---|\n'), /표 중복/);
});

test('발견이 없으면 상태에 맞는 미발견 문구가 필요하다', () => {
  const empty = valid.replace(/\| 번호 \| 결함 ID[\s\S]*?\n\n/, '이번 점검 범위에서 발견되지 않음\n\n').replace('| 긴급 | 1 | 1 | 0 | 2 |', '| 긴급 | 0 | 0 | 0 | 0 |')
    .replace('**2번:** 남의 대화가 보임', '발견되지 않음').replace('**1번:** 남의 주문이 보임', '발견되지 않음');
  assert.equal(checkReport(empty).findings, 0);
  assert.throws(() => checkReport(empty.replace('이번 점검 범위에서 발견되지 않음', '안전함')), /발견 내용 누락/);
});

test('부분 점검은 잠정 집계와 누락 사유가 필요하다', () => {
  const partial = change('| 점검 상태 | 완료 |', '| 점검 상태 | 부분 |');
  assert.throws(() => checkReport(partial), /부분 점검 근거 누락/);
  const complete = partial.replace('| 집계 범위 | 전체 |', '| 집계 범위 | 확인한 범위의 잠정 집계 |').replace('| 누락 범위와 사유 | 없음 |', '| 누락 범위와 사유 | 결제 모듈 읽기 거절 |');
  assert.equal(checkReport(complete).status, '부분');
  assert.throws(() => checkReport(complete.replace('결제 모듈 읽기 거절', '없음 (전부 확인함)')), /부분 점검 근거/);
});

test('범위 안의 도구가 빠지거나 집계가 잠정이면 완료로 인정하지 않는다', () => {
  const external = change('| 전체 |', '| 전체. 도구 2개 중 2개의 실행 코드 확인. 외부 1개는 호출 코드만 확인 |');
  assert.equal(checkReport(external).status, '완료');
  assert.throws(() => checkReport(external.replace('2개 중 2개', '2개 중 1개')), /완료/);
  assert.throws(() => checkReport(change('| 전체 |', '| 전체. 도구 2개 중 1개만 확인 |')), /완료/);
  assert.throws(() => checkReport(change('사유 | 없음', '사유 | 결제 도구 읽기 거절')), /완료/);
  assert.throws(() => checkReport(change('| 전체 |', '| 잠정 집계 |')), /완료/);
  assert.throws(() => checkReport(change('| 점검 상태 | 완료 |', '| 점검 상태 | 부분 |\n| 점검 상태 | 완료 |')), /중복/);
});

for (const [name, from, to, message] of [
  ['집계와 발견 수 불일치', '| 긴급 | 1 | 1 | 0 | 2 |', '| 긴급 | 2 | 0 | 0 | 2 |', /집계 불일치/],
  ['합계 오류', '| 긴급 | 1 | 1 | 0 | 2 |', '| 긴급 | 1 | 1 | 0 | 1 |', /집계 불일치/],
  ['결함 ID 중복', 'shop/AI-04/ChatController.chat/owner', 'shop/AI-01/OrderTools.getOrder/owner', /결함 ID 중복/],
  ['결함 ID 형식', 'shop/AI-04/ChatController.chat/owner', 'AI-04', /결함 ID 중복 또는 형식/],
  ['권한 지도 열 누락', ' | 전달 필드 | 후속 동작 |', ' | 전달 필드 |', /열/],
  ['권한 지도 빈 칸', '| 주문 상태 |', '|  |', /빈 칸/],
  ['점검 상태에 붙은 설명', '| 점검 상태 | 완료 |', '| 점검 상태 | 완료(코드 읽기 기준) |', /상태 누락/],
  ['점검 ID 누락', '| 점검 ID | 2026-12-30-01 |\n', '', /점검 ID/],
  ['허위 정보 항목을 점검했다고 표시', '| 점검하지 않음 |', '| 발견되지 않음 |', /OWASP/],
  ['발견이 있는데 OWASP 표에는 없음', '**1번:** 남의 주문이 보임', '발견되지 않음', /OWASP 번호별 결과 불일치/],
  ['OWASP 표가 없는 발견을 가리킴', '**2번:** 남의 대화가 보임', '**2번, 3번:** 남의 대화가 보임', /OWASP 번호별 결과 불일치/],
  ['긴급 결함의 상세 누락', '### 2. 남의 대화 조회', '### 남의 대화 조회', /상세 누락/],
  ['점검 도구 누락', '| 점검 도구 | ' + tool + ' |\n', '', /점검 도구/],
  ['마지막 구역이 잘림', /\n## 확인하지 못한 부분[\s\S]+$/, '\n', /잘린 출력/],
]) {
  test('거절 · ' + name, () => assert.throws(() => checkReport(from instanceof RegExp ? valid.replace(from, to) : change(from, to)), message));
}

test('일찍 끝난 점검은 상태와 버전만 남기고 집계하지 않는다', () => {
  assert.equal(checkShort('점검 상태 미시작 · 코드 미제공 · ' + tool).status, '미시작');
  assert.equal(checkShort('**점검 상태:** 완료 · 점검 범위에서 AI 기능을 찾지 못함\n점검 도구: ' + tool).status, '완료');
  assert.throws(() => checkShort('점검 상태 미시작 · 코드 미제공'), /버전 누락/);
  assert.throws(() => checkShort('점검 상태 완료 · 안전함 · ' + tool), /미발견 표시/);
  assert.throws(() => checkShort('점검 상태 실패 · ' + tool + '\n| 심각도 | 확인됨 |'), /집계/);
});

const zero = { 확인됨: 0, 의심: 0, '코드로 확인 불가': 0 };
const none = { 긴급: zero, 높음: zero, 보통: zero, 낮음: zero };
const some = { ...none, 긴급: { ...zero, 확인됨: 1 } };
const summary = (status, features, modules, counts, more) => '```json\n' + JSON.stringify({
  format: 'ai-audit-summary/1', tool, status, ai_features: features,
  modules: modules && { requested: modules[0], completed: modules[1], missing: modules[2] }, provisional: status === '부분', counts, ...more
}, null, 2) + '\n```';

test('전문·짧은 안내·요약의 버전을 현재 매니페스트와 대조한다', () => {
  for (const other of ['ai-audit 0.4.0', tool + '.1', tool + '-beta']) {
    assert.throws(() => checkReport(valid.replace(tool, other)), /버전/);
    assert.throws(() => checkShort('점검 상태 미시작 · ' + other), /버전/);
    assert.throws(() => checkSummary(summary('실패', '미확인', [1, 0, 1], null, { tool: other })), /버전/);
  }
});

test('두 번째 점검 정보 표와 서로 다른 짧은 점검 상태를 거절한다', () => {
  const extra = '\n| 항목 | 내용 |\n|---|---|\n| 점검 상태 | 부분 |\n';
  assert.throws(() => checkReport(valid + extra), /중복/);
  assert.throws(() => checkShort('점검 상태 미시작 · ' + tool + '\n점검 상태 부분'), /상태/);
});

test('도구 확인 수의 분수 표기와 총 개수 표기에서도 누락을 확인한다', () => {
  for (const text of ['도구 1/2개', '도구 총 2개 중 1개', '도구 2개 중 1개', '도구 2/2개, 작업 1 / 3개']) {
    assert.throws(() => checkReport(change('| 전체 |', '| 전체. ' + text + ' |')), /완료/);
  }
  for (const text of ['도구 2/2개', '도구 총 2개 중 2개', '도구 2개 중 2개']) {
    assert.equal(checkReport(change('| 전체 |', '| 전체. ' + text + ' |')).status, '완료');
  }
});

test('요약 객체의 키 순서는 자유롭고 문자열 자리에 배열을 넣을 수 없다', () => {
  const source = summary('부분', '있음', [1, 0, 1], some);
  const data = JSON.parse(source.split('\n').slice(1, -1).join('\n'));
  const block = value => '\x60\x60\x60json\n' + JSON.stringify(value) + '\n\x60\x60\x60';
  const reversed = JSON.stringify(data, (_, value) => value && typeof value === 'object'
    ? Object.fromEntries(Object.entries(value).reverse()) : value);
  assert.equal(checkSummary(block(JSON.parse(reversed))).findings, 1);
  for (const key of ['tool', 'status', 'ai_features', 'format']) {
    assert.throws(() => checkSummary(block({ ...data, [key]: [data[key]] })), /문자열/);
  }
  assert.throws(() => checkSummary(source.replace('"있음"', 'SYNTH_PRIVATE_NAME')), { message: '요약 JSON 구문 오류' });
});

test('요약의 여덟 가지 상황을 구분한다', () => {
  for (const [status, features, modules, counts, findings] of [
    ['미시작', '미확인', null, null, null], ['실패', '미확인', [2, 0, 2], null, null],
    ['완료', '없음', [1, 1, 0], null, null], ['부분', '미확인', [2, 1, 1], null, null],
    ['부분', '있음', [2, 1, 1], none, 0], ['부분', '있음', [2, 1, 1], some, 1],
    ['완료', '있음', [1, 1, 0], none, 0], ['완료', '있음', [1, 1, 0], some, 1],
  ]) assert.deepEqual(checkSummary(summary(status, features, modules, counts)), { status, findings, features: null });
});

for (const [name, text, message] of [
  ['블록 밖의 글', summary('완료', '있음', [1, 1, 0], some) + '\n요약입니다.', /블록만/],
  ['잘린 블록', summary('완료', '있음', [1, 1, 0], some).slice(0, -20), /블록만/],
  ['조사하지 못했는데 0건', summary('실패', '미확인', [1, 0, 1], none), /집계 불일치/],
  ['AI 기능이 없는데 0건', summary('완료', '없음', [1, 1, 0], none), /집계 불일치/],
  ['빠진 모듈이 있는데 완료', summary('완료', '있음', [2, 1, 1], some), /모듈 수/],
  ['모두 조사했는데 부분', summary('부분', '있음', [1, 1, 0], some), /모듈 수/],
  ['정확히 표현할 수 없는 건수', summary('완료', '있음', [1, 1, 0], { ...none, 낮음: { ...zero, 의심: 2 ** 53 } }), /집계 불일치/],
  ['합계가 안전한 정수 범위를 벗어남', summary('완료', '있음', [1, 1, 0], { ...some, 낮음: { ...zero, 의심: Number.MAX_SAFE_INTEGER } }), /집계 불일치/],
  ['음수', summary('완료', '있음', [1, 1, 0], { ...none, 낮음: { ...zero, 의심: -1 } }), /집계 불일치/],
  ['결함 ID를 덧붙임', summary('완료', '있음', [1, 1, 0], some, { ids: ['shop/AI-01/OrderTools.getOrder/owner'] }), /항목 불일치/],
  ['다른 형식 버전', summary('완료', '있음', [1, 1, 0], some, { format: 'ai-audit-summary/2' }), /형식/],
]) test('요약 거절 · ' + name, () => assert.throws(() => checkSummary(text), message));

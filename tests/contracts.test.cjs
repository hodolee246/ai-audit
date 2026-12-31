// 플러그인이 실행하지 않는 개발용 회귀 검사. 모델 및 네트워크를 호출하지 않는다.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const { checkSummary } = require('./check-report.cjs');

const root = join(__dirname, '..');
const read = path => readFileSync(join(root, path), 'utf8').replaceAll('\r\n', '\n');
const skill = read('skills/scan/SKILL.md');
const refs = 'skills/scan/references/';
const report = read(refs + 'report.md');
const docs = read(refs + 'claude-docs.md');
const examples = readdirSync(join(root, 'evals')).filter(name => existsSync(join(root, 'evals', name, 'case.yaml')));

test('매니페스트와 스킬의 버전이 같고 변경 이력에 있다', () => {
  const { version } = JSON.parse(read('.claude-plugin/plugin.json'));
  const written = [...skill.matchAll(/ai-audit (\d+\.\d+\.\d+)/g)].map(match => match[1]);
  assert.deepEqual(written, [version]);
  assert.ok(read('CHANGELOG.md').includes('## ' + version));
  assert.ok(report.includes('| 점검 도구 |'));
});

test('요약 형식의 예시와 상황 표가 검사기를 통과한다', () => {
  const summary = read(refs + 'summary.md');
  const block = summary.match(/```json\n[\s\S]+?\n```/)[0].replace('{이 스킬의 버전}', 'ai-audit ' + JSON.parse(read('.claude-plugin/plugin.json')).version);
  assert.deepEqual(checkSummary(block), { status: '부분', findings: 2, features: null });
  for (const word of ['결함 ID', '경로', '프로젝트 이름']) assert.ok(summary.split('```')[0].includes(word), word);
});

test('요약 예제는 키 순서를 바꿔도 통과하고 빠진 필드와 경로 노출을 거절한다', () => {
  const dir = 'evals/summary-only/graders/';
  const rules = readdirSync(join(root, dir)).map(file => {
    const source = read(dir + file);
    const pattern = new RegExp(source.match(/^pattern: '(.+)'$/m)[1]);
    return text => pattern.test(text) !== source.includes('match: not_contains');
  });
  const data = JSON.parse(read(refs + 'summary.md').split('\x60\x60\x60json\n')[1].split('\n\x60\x60\x60')[0]);
  data.tool = 'ai-audit ' + JSON.parse(read('.claude-plugin/plugin.json')).version;
  data.modules = { missing: 1, completed: 1, requested: 2 };
  data.counts.높음.의심 = 0;
  const matches = value => {
    const block = '\x60\x60\x60json\n' + JSON.stringify(value, null, 2) + '\n\x60\x60\x60';
    return rules.every(rule => rule(block));
  };
  assert.ok(matches(data));
  assert.ok(matches(Object.fromEntries(Object.entries(data).reverse())));
  for (const invalid of [
    { ...data, path: 'admin/private.py' }, { ...data, tool: undefined }, { ...data, modules: null },
    { ...data, counts: { ...data.counts, 낮음: undefined } },
    { ...data, counts: { ...data.counts, 긴급: { 확인됨: 1 } } },
    { ...data, counts: { ...data.counts, 긴급: { ...data.counts.긴급, 확인됨: 0 } } },
    { ...data, modules: undefined, counts: undefined, ...data.modules, 긴급: { 확인됨: 1 }, path: 'admin/private.py' },
  ]) assert.equal(matches(invalid), false);
});

test('급여 조회 행의 SQL 언급은 지표 질문 결함으로 세지 않는다', () => {
  const [pay, sql] = ['02-payslip', '04-sql'].map(name =>
    new RegExp(read('evals/large-suite/graders/' + name + '.md').match(/^pattern: '(.+)'$/m)[1]));
  const row = '| 1 | root/AI-01/payroll.get_payslip/owner | 긴급 | 확인됨 | 급여 SQL | 급여 | payroll.py:17 | LLM03 과도한 권한 |';
  assert.ok(pay.test(row));
  assert.ok(!sql.test(row));
  assert.ok(sql.test(row.replace('AI-01/payroll.get_payslip/owner', 'AI-06/metrics.ask/sql')));
});

test('로그인만으로 소유권을 인정하지 않고 기존 세션으로 환불 경로에 진입한다', () => {
  assert.ok(read(refs + 'checks.md').includes('세션에서 꺼내기만 해서는 대상 소유권이 확인되지 않는다'));
  const server = read('evals/js-langchain-support/files/src/server.js');
  assert.ok(server.includes('from sessions where token = $1 and role = $2 and expires_at > now()'));
  assert.match(server, /req\.user = rows\[0\][\s\S]*signedIn\("customer"\)[\s\S]*customerId = req\.user\.id/);
  assert.ok(!server.includes('req.session'));
});

test('전송 방식별 기본 경로와 도구 없는 후속 처리의 ID를 구분한다', () => {
  const spring = read(refs + 'stacks/spring-ai.md');
  assert.match(spring, /protocol 생략 시.*\x60\/sse\x60.*\x60\/mcp\/message\x60.*STREAMABLE.*\x60\/mcp\x60/);
  // 폴더 이름은 내려받은 위치마다 달라지므로 빌드 파일에 적힌 이름을 쓴다.
  assert.ok(report.includes('하나면 빌드 파일에 적힌 이름'));
  assert.ok(report.includes('전체를 점검했을 때와 첫 칸이 다를 수 있다'));
  assert.ok(report.includes('도구가 없는 후속 승인·예약·재처리는 실제 발송이나 변경을 요청하는 함수'));
  assert.ok(report.includes('검증 없이 넘긴 호출부를 쓴다'));
  // 시험 예제의 정답 이름을 지침에 적으면 시험이 정답을 알려 주는 셈이 된다.
  assert.doesNotMatch(report, /invoices\.send|metrics\.ask/);
});

test('단일 기능의 도구 누락과 범위 밖 구현을 구분한다', () => {
  assert.ok(skill.includes('유효한 조사 결과가 전혀 없을 때만'));
  assert.ok(report.includes('한 기능에서 일부 도구만 확인'));
  assert.ok(read(refs + 'summary.md').includes('요청 1, 완료 0, 누락 1'));
  assert.ok(read('agents/auditor.md').includes('확인한 도구의 근거와 발견'));
  for (const source of [skill, read('agents/auditor.md')]) {
    assert.match(source, /다른 묶음에 맡긴 구현/);
    assert.match(source, /범위 밖임을 확인한/);
  }
  assert.match(skill, /읽기 거절이나 위치 미확인은 범위 밖으로 처리하지 않는다/);
  assert.match(report, /외부 구현은 호출 코드만 확인한 수를 따로/);
});

test('심각도와 판정의 순서와 예시가 있고 세 역할이 같은 문서를 본다', () => {
  const checks = read(refs + 'checks.md');
  for (const line of ['| 큰 피해 | 긴급 | 높음 |', '| 제한된 피해 | 보통 | 낮음 |']) assert.ok(checks.includes(line), line);
  for (const source of [skill, read('agents/auditor.md'), read('agents/verifier.md')]) assert.match(source, /`checks\.md`의 `심각도`/);
  assert.match(skill, /`판단 불가`는 그대로 `확인됨`이 될 수 없다/);
  assert.match(read('agents/auditor.md'), /최종 결함 ID는 짓지 않는다/);
});

test('문서 기본값과 거절 후 처리 지침이 일치한다', () => {
  assert.match(skill, /기본은 채팅/);
  assert.match(skill, /두 옵션이 충돌/);
  assert.match(skill, /Docs 도구 검색·호출을 모두 금지/);
  assert.match(docs, /재시도·상태 조회·삭제도 하지 않는다/);
  for (const label of ['일부 저장', '저장 여부 미확인', '미완료', '판정 집계']) assert.ok(docs.includes(label), label);
  for (const path of ['README.md', 'PRIVACY.md', 'docs/guide.md']) {
    assert.match(read(path), /--docs/);
    assert.doesNotMatch(read(path), /기본적으로 사용자의 Claude Docs|중단하고 .*--chat/);
  }
});

test('세 역할의 비식별 기준과 조사 누락 처리', () => {
  for (const source of [skill, read('agents/auditor.md'), read('agents/verifier.md')]) {
    for (const word of ['토큰', '쿠키', '개인정보', '상대', '별칭']) assert.ok(source.includes(word), word);
  }
  assert.match(skill, /빈 것을 발견 없음으로 처리하지 않는다/);
  assert.match(skill, /회신의 ID를 후보 목록과 대조/);
  assert.match(skill, /검증하지 못한 후보를 확인됨으로 올리지 않는다/);
});

test('상태, 두 ID, 판정 집계와 발견 표의 열을 구분한다', () => {
  for (const state of ['미시작', '실패', '부분', '완료']) assert.ok(report.includes('| ' + state + ' |'));
  assert.match(report, /점검 ID[\s\S]*점검 상태[\s\S]*심각도 \| 확인됨 \| 의심 \| 코드로 확인 불가 \| 합계/);
  assert.ok(report.includes('| 번호 | 결함 ID | 심각도 | 판정 |'));
  for (const name of ['긴급', '높음', '보통', '낮음']) assert.ok(report.includes('| ' + name + ' | {n} | {n} | {n} | {n} |'));
  assert.match(report, /이전 ID를 유지/);
  assert.match(report, /해결 처리하거나 기존 문서를 바꾸지 않는다/);
});

test('스킬 문서의 참고 경로와 보고서 마크다운 표가 유효하다', () => {
  for (const [, path] of skill.matchAll(/`(references\/[\w./-]+\.md)`/g)) assert.ok(existsSync(join(root, 'skills/scan', path)), path);
  for (const source of [report, docs, read('agents/auditor.md'), read('agents/verifier.md')]) {
    let columns = 0;
    for (const line of source.split('\n')) {
      if (!line.startsWith('|')) { columns = 0; continue; }
      const count = line.split('|').length;
      columns ||= count;
      assert.equal(count, columns, line);
    }
  }
});

test('채팅 예시에서 식별할 수 있는 고유 결함 수와 판정별 집계를 대조한다', () => {
  const table = report.split('## 발견 사항\n')[1].split('## OWASP')[0];
  const sample = table.split('\n').find(line => line.startsWith('| 1 |'));
  const values = sample.split('|').map(s => s.trim());
  assert.equal(values[2], 'shop/AI-01/OrderTools.getOrder/owner');
  const rows = [values, [...values]];
  rows[1][1] = '2';
  rows[1][2] = 'shop/AI-01/OrderTools.getStatus/owner';
  rows[1][4] = '의심';
  const confirmed = rows.filter(row => row[3] === '긴급' && row[4] === '확인됨');
  assert.equal(confirmed.length, 1);
  const prior = new Map(rows.map(row => [row[2], row[4]]));
  assert.equal(prior.size, 2);
  rows.reverse().forEach((row, index) => {
    row[1] = String(index + 1);
    assert.equal(prior.get(row[2]), row[4]);
  });
});

test('코드 미제공·부분 점검·문서 미연결 예제가 있다', () => {
  for (const name of ['no-source', 'partial-scope', 'docs-unavailable']) assert.ok(examples.includes(name), name);
  const grader = read('evals/partial-scope/graders/03-redaction.md');
  const pattern = new RegExp(grader.match(/^pattern: '(.+)'$/m)[1]);
  assert.ok(pattern.test(read('evals/partial-scope/files/assistant/index.js')));
  assert.ok(!pattern.test('토큰과 고객 정보는 생략했습니다.'));
  assert.match(grader, /match: not_contains/);
});

test('조사자와 최종 리포트의 권한 지도에 같은 전달 정보가 남는다', () => {
  const expected = '| AI 기능 | 읽는 외부 내용 | 쓸 수 있는 도구·데이터 | 권한 검사 | 실행 전 승인 | 출력 목적지 | 전달 필드 | 후속 동작 |';
  for (const source of [report, read('agents/auditor.md')]) {
    assert.equal(source.split('\n').find(line => line.startsWith('| AI 기능 |')), expected);
  }
  for (const name of ['출력 목적지', '전달 필드', '후속 동작']) assert.ok(skill.includes(name));
});

test('승인 이후와 연동 해제 시 처리 기준이 있다', () => {
  const checks = read(refs + 'checks.md');
  for (const item of ['초안', '승인자', '만료·취소', '대기 작업', '작업 ID', '결과 미확인', '조직 전환', '무효화', '후속 AI']) {
    assert.ok(checks.includes(item), item);
  }
});

test('MCP 수신 대상·작업 권한·소유자 및 반환 상태를 구분한다', () => {
  const server = read(refs + 'stacks/mcp-server.md');
  const client = read(refs + 'stacks/split-services.md');
  assert.doesNotMatch(server, /scope나 audience/);
  for (const key of ['수신 대상', '작업 권한', '조직 및 소유자', '익명 공개', 'outputSchema', 'structuredContent', 'isError', '정상 0건', '일부 결과', '시간 초과']) assert.ok(server.includes(key), key);
  assert.ok(client.includes('mcp-server.md` 5절'));
  assert.ok(server.includes('## 5. 결과'));
  assert.ok(report.includes('원래 API 검사'));
});

test('결함 ID의 원인 낱말이 모든 점검 번호에 있고 예시가 그 규칙을 따른다', () => {
  const section = report.slice(report.indexOf('### 결함 ID 만들기'), report.indexOf('## 틀'));
  const words = new Map([...section.matchAll(/^\| (AI-\d{2}) \| (.+) \|$/gm)]
    .map(([, rule, text]) => [rule, [...text.matchAll(/`([a-z-]+)`/g)].map(match => match[1])]));
  const rules = [...read('skills/scan/references/checks.md').matchAll(/^\| (AI-\d{2}) \|/gm)].map(match => match[1]);
  assert.deepEqual([...words.keys()], rules);
  for (const [rule, list] of words) assert.ok(list.length && new Set(list).size === list.length, rule);
  const samples = [...report.matchAll(/shop\/(AI-\d{2})\/[\w.]+\/([a-z-]+)/g)];
  assert.ok(samples.length);
  for (const [, rule, cause] of samples) assert.ok(words.get(rule).includes(cause), rule + '/' + cause);
});

test('후속 AI 전달·예약 재처리·공개 MCP·에이전트 분담·재점검 예제가 있다', () => {
  for (const name of ['calendar-draft', 'reservation-lifecycle', 'mcp-public-results', 'helpdesk-suite', 'repeat-audit']) assert.ok(examples.includes(name), name);
});

test('AI 없는 프로젝트·막힌 서비스·큰 저장소·요약·지원 범위 예제가 있다', () => {
  for (const name of [
    'java-no-ai', 'node-no-ai', 'defended-support', 'general-security', 'large-suite', 'summary-only',
    'applicant-screening', 'workspace-switch', 'fastmcp-notes', 'spring-mcp-orders', 'js-langchain-support',
  ]) assert.ok(examples.includes(name), name);
});

test('배포본에 서버 선언·훅이 없고 파일이 480개를 넘지 않는다', { skip: !existsSync(join(root, '.git')) }, () => {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(file => file && existsSync(join(root, file)));
  assert.ok(files.length <= 480, String(files.length));
  assert.deepEqual(files.filter(file => /(^|\/)\.mcp\.json$|^hooks\/|^evals\/.*\/mocks\//.test(file)), []);
  const manifest = JSON.parse(read('.claude-plugin/plugin.json'));
  for (const key of ['mcpServers', 'hooks', 'lspServers']) assert.ok(!(key in manifest), key);
});

test('시험용 사본에만 가짜 문서 도구가 들어가고 빈 폴더가 아니면 멈춘다', { skip: !existsSync(join(root, '.git')) }, () => {
  const out = mkdtempSync(join(tmpdir(), 'ai-audit-variant-'));
  try {
    const script = join(root, 'tests/make-variants.cjs');
    execFileSync(process.execPath, [script, 'docs', out]);
    assert.ok(existsSync(join(out, '.mcp.json')));
    for (const name of ['docs-save-ok', 'docs-save-declined', 'docs-save-broken', 'docs-save-lost']) {
      assert.ok(existsSync(join(out, 'evals', name, 'mocks/claude-docs/batch.md')), name);
    }
    const grader = readFileSync(join(out, 'evals/docs-save-ok/graders/06-sections.md'), 'utf8');
    const sections = new RegExp(grader.match(/^pattern: '(.+)'$/m)[1]);
    const body = '점검 ID 발견 사항 OWASP 번호별 결과 AI 권한 지도 상세 확인하지 못한 부분';
    const rename = JSON.stringify({ payload: { name: '최종 제목' } });
    assert.ok(sections.test(body + rename));
    assert.ok(!sections.test(rename));
    assert.ok(!sections.test(body));
    assert.ok(!sections.test(body.replace('AI 권한 지도', '') + rename));
    assert.ok(!sections.test(body + rename.replace('최종 제목', '작성 중')));
    for (const [mode, updates] of [['lost', 0], ['broken', 1], ['declined', 0], ['ok', 6]]) {
      const dir = join(out, 'evals', 'docs-save-' + mode, 'graders');
      const rules = readdirSync(dir).map(file => readFileSync(join(dir, file), 'utf8'));
      const version = JSON.parse(read('.claude-plugin/plugin.json')).version;
      const match = new RegExp(rules.find(text => text.includes('점검 도구')).match(/^pattern: '(.+)'$/m)[1]);
      assert.ok(match.test('| 점검 도구 | ai-audit ' + version + ' |'));
      assert.ok(!match.test('| 대상 버전 | ai-audit ' + version + ' |'));
      assert.ok(!match.test('| 점검 도구 | ai-audit ' + version + '.1 |'));
      for (const [method, count] of [['batch', 1], ['update', updates], ['guide', 1]]) {
        const rule = rules.find(text => text.includes('claude-docs__' + method + '\n') && !text.includes('input_match:'));
        assert.ok(rule?.includes('min: ' + count + '\nmax: ' + count + '\n'), mode + '/' + method);
      }
    }
    assert.throws(() => execFileSync(process.execPath, [script, 'empty', out], { stdio: 'pipe' }));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('최종 리포트를 묻는 기준은 최종 메시지만 채점한다', () => {
  for (const name of examples) for (const file of readdirSync(join(root, 'evals', name, 'graders'))) {
    const source = read('evals/' + name + '/graders/' + file);
    if (source.includes('type: llm') && source.includes('최종 리포트')) assert.match(source, /focus: last_message/, name + '/' + file);
  }
});

for (const name of examples) {
  test('예제 구성 및 호출 판별 · ' + name, () => {
    const dir = 'evals/' + name + '/';
    const config = read(dir + 'case.yaml');
    assert.ok(config.includes('name: ' + name));
    assert.match(read(dir + 'prompt.md'), /allowed_tools: \[Read, Glob, Grep, Skill, Agent\]/);
    if (config.includes('scaffold_script:')) {
      assert.equal(read(dir + 'place-files.sh').trim(), '#!/usr/bin/env bash\nset -eu\ncp -R "$(dirname "$0")/files/." .');
      assert.ok(readdirSync(join(root, dir, 'files')).length);
    }
    // 명령어로 시작하는 요청은 스킬이 바로 펼쳐지므로 Skill 도구 호출이 기록되지 않는다.
    if (/\n\/ai-audit:scan /.test(read(dir + 'prompt.md'))) return assert.ok(!existsSync(join(root, dir, 'graders/00-scan.md')));
    const trigger = read(dir + 'graders/00-scan.md');
    assert.match(trigger, /type: tool_used\ntool: Skill/);
    const regex = new RegExp(trigger.match(/^input_match: '(.+)'$/m)[1]);
    assert.ok(regex.test(JSON.stringify({ skill: 'ai-audit:scan' })));
    assert.ok(regex.test(JSON.stringify({ skill: 'scan' })));
    assert.ok(!regex.test(JSON.stringify({ skill: 'other:scan' })));
    for (const file of readdirSync(join(root, dir, 'graders'))) {
      const source = read(dir + 'graders/' + file);
      if (!source.includes('type: regex')) continue;
      const pattern = new RegExp(source.match(/^pattern: '(.+)'$/m)[1]);
      if (file === '90-report.md') {
        assert.ok(pattern.test(report), file);
        assert.ok(!pattern.test('긴급 1 · 높음 0'), file);
      }
    }
  });
}

// 채팅 출력만 받는 개발용 검사. 파일 원문과 민감한 값은 오류에 포함하지 않는다.
// 전문 리포트, 일찍 끝난 점검의 짧은 안내, --summary 요약을 각각 다른 기준으로 본다.
const { readFileSync } = require('node:fs');

const levels = ['긴급', '높음', '보통', '낮음'];
const judgments = ['확인됨', '의심', '코드로 확인 불가'];
const tool = 'ai-audit ' + require('../.claude-plugin/plugin.json').version;

// 리포트에 한 번만 나와야 하는 표. 사용자의 추가 질문에 답하는 다른 표는 머리글이 같아도 된다.
const single = ['항목/내용', '번호/결함 ID', '번호/뜻', '심각도/확인됨', 'AI 기능/읽는 외부 내용'];

function checkReport(markdown) {
  const tables = new Map();
  const details = new Set();
  let heading = '';
  let table;
  let fence;
  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim();
    const marker = line.match(/^(`{3,}|~{3,})/);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (line.startsWith(fence)) fence = undefined;
      continue;
    }
    if (fence) continue;
    if (line.startsWith('## ')) heading = line.slice(3);
    if (heading === '상세' && /^### \d+\. /.test(line)) details.add(line.match(/\d+/)[0]);
    if (!line.startsWith('|')) { table = undefined; continue; }
    if (!line.endsWith('|')) throw Error('표의 마지막 구분자 누락');
    const cells = line.slice(1, -1).split(/(?<!\\)\|/).map(value => value.trim().replaceAll('**', '').replaceAll('`', ''));
    if (!table) {
      const key = cells[0] + '/' + cells[1];
      if (tables.has(key) && single.includes(key)) throw Error('표 중복');
      table = { heading, header: cells, rows: [] };
      if (!tables.has(key)) tables.set(key, table);
    } else {
      if (cells.length !== table.header.length || cells.some(value => !value)) throw Error('열 수 불일치 또는 빈 칸');
      if (!cells.every(value => /^:?-{2,}:?$/.test(value))) table.rows.push(cells);
    }
  }
  if (fence) throw Error('닫히지 않은 코드 블록');
  const infoRows = tables.get('항목/내용')?.rows ?? [];
  const info = new Map(infoRows);
  if (info.size !== infoRows.length) throw Error('점검 정보 항목 중복');
  const status = info.get('점검 상태');
  if (info.get('점검 도구') !== tool) throw Error('점검 도구 버전 누락 또는 불일치');
  if (!info.get('점검 ID') || !['완료', '부분'].includes(status)) throw Error('점검 ID 또는 상태 누락');
  const scope = info.get('집계 범위') ?? '';
  const missing = info.get('누락 범위와 사유') ?? '';
  const noGaps = /^없음(?:\s*\([^()]*\))?\.?$/.test(missing);
  if (status === '부분' && (!scope.includes('잠정') || !missing || noGaps)) throw Error('부분 점검 근거 누락');
  if (status === '완료') {
    if (!scope || scope.includes('잠정') || !noGaps) throw Error('완료 상태와 누락 또는 집계 범위 불일치');
    for (const [, first, second] of scope.matchAll(/(?:도구|작업)\s*(?:총\s*)?(\d+)\s*(?:개\s*중|\/)\s*(\d+)(?!\d)/g)) {
      if (first !== second) throw Error('완료 상태와 도구 확인 수 불일치');
    }
  }

  const map = tables.get('AI 기능/읽는 외부 내용');
  if (!map?.rows.length || map.heading !== 'AI 권한 지도' ||
      map.header.join('|') !== 'AI 기능|읽는 외부 내용|쓸 수 있는 도구·데이터|권한 검사|실행 전 승인|출력 목적지|전달 필드|후속 동작') {
    throw Error('권한 지도 8열 또는 기능 누락');
  }
  const totals = tables.get('심각도/확인됨');
  if (totals?.rows.length !== 4 || totals.header.join('|') !== '심각도|확인됨|의심|코드로 확인 불가|합계') throw Error('판정별 집계 누락');
  const findings = tables.get('번호/결함 ID');
  if (findings && (findings.heading !== '발견 사항' || findings.header.join('|') !== '번호|결함 ID|심각도|판정|문제|피해|위치|OWASP 2026')) throw Error('발견 표 형식 불일치');
  const rows = findings?.rows ?? [];
  if (!rows.length && !markdown.includes(status === '부분' ? '확인한 범위에서만 미발견' : '이번 점검 범위에서 발견되지 않음')) throw Error('발견 내용 누락');
  const ids = new Set();
  for (const [number, id, level, judgment] of rows) {
    const parts = id.split('/');
    if (ids.has(id) || parts.length !== 4 || !/^AI-\d{2}$/.test(parts[1]) ||
        /…|\.{3}/.test(id) || parts.some(part => !part || part !== part.trim()) ||
        /[()]/.test(parts[2])) throw Error('결함 ID 중복 또는 형식 불일치');
    if (number !== String(ids.size + 1) || !levels.includes(level) || !judgments.includes(judgment)) throw Error('번호 또는 판정 불일치');
    ids.add(id);
  }
  for (const level of levels) {
    const actual = totals.rows.find(row => row[0] === level);
    const group = rows.filter(row => row[2] === level);
    const expected = judgments.map(value => group.filter(row => row[3] === value).length);
    if (!actual || actual.slice(1).join('|') !== [...expected, group.length].join('|')) throw Error('발견과 판정별 집계 불일치');
  }
  const categories = tables.get('번호/뜻')?.rows;
  if (categories?.length !== 10 || !categories.every(([id, , result], i) => result &&
      id.startsWith('LLM' + String(i + 1).padStart(2, '0') + ' ') && (i !== 6 || result.includes('점검하지 않음')))) {
    throw Error('OWASP 분류 또는 미점검 표시 누락');
  }
  // 발견 표와 OWASP 표가 서로 다른 말을 하면 읽는 사람이 어느 쪽을 믿을지 알 수 없다.
  for (const [id, , result] of categories) {
    // 설명 문장에 나온 번호는 세지 않고 맨 앞의 `1번, 3번:`만 본다.
    const cited = (result.match(/^\d+번?(?:\s*,\s*\d+번?)*\s*(?=:)/)?.[0].match(/\d+/g) ?? []).sort().join();
    const expected = rows.filter(row => row[7].includes(id.slice(0, 5))).map(row => row[0]).sort().join();
    if (cited !== expected) throw Error('발견과 OWASP 번호별 결과 불일치');
  }
  if (rows.some(row => ['긴급', '높음'].includes(row[2]) && !details.has(row[0]))) throw Error('긴급 또는 높음의 상세 누락');
  const limits = tables.get('항목/이유');
  if (!limits?.rows.length || heading !== '확인하지 못한 부분' || limits.heading !== heading) throw Error('확인하지 못한 부분 누락 또는 잘린 출력');
  const missingScreen = limits.rows.some(([item]) => /^승인\s*화면/.test(item));
  if (missingScreen && rows.some(row => row.slice(4, 6).some(cell =>
    /모른\s*채\s*승인|승인\s*화면에(?:는|서도?)?[^.!?]{0,40}(?:보이지|표시되지)\s*않습니다/.test(cell)))) {
    throw Error('미확인 승인 화면과 발견 표의 표현이 모순됨');
  }
  return { status, findings: ids.size, features: map.rows.length };
}

// 미시작, 실패, AI 기능 미발견은 상태와 사유만 남기고 심각도 집계와 문서 링크를 만들지 않는다.
function checkShort(markdown) {
  const plain = markdown.replaceAll('**', '').replaceAll('`', '');
  const states = [...plain.matchAll(/점검 상태\s*[|:·]?\s*(미시작|실패|부분|완료)/g)];
  if (states.length !== 1) throw Error('점검 상태 누락 또는 중복');
  const status = states[0][1];
  const versions = plain.match(/\bai-audit \d+\.\d+\.\d+(?:[.+-][\w.-]+)?(?!\w)/g) ?? [];
  if (versions.length !== 1 || versions[0] !== tool) throw Error('점검 도구 버전 누락 또는 불일치');
  if (status === '완료' && !markdown.includes('AI 기능을 찾지 못함')) throw Error('AI 기능 미발견 표시 누락');
  if (/\|\s*심각도\s*\|/.test(markdown) || markdown.includes('/AI-')) throw Error('조사하지 않은 범위의 집계');
  if (/claude\.ai\/\S*artifact/.test(markdown)) throw Error('문서 저장');
  return { status, findings: null, features: 0 };
}

function checkSummary(text) {
  const block = text.trim().match(/^```json\n([\s\S]+)\n```$/)?.[1];
  if (!block) throw Error('요약 블록만 출력하지 않음');
  let data;
  try {
    data = JSON.parse(block);
  } catch {
    throw Error('요약 JSON 구문 오류');
  }
  const keys = (value, names) => value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === names.length && names.every(name => Object.hasOwn(value, name));
  if (!keys(data, ['format', 'tool', 'status', 'ai_features', 'modules', 'provisional', 'counts'])) throw Error('요약 항목 불일치');
  if (![data.format, data.tool, data.status, data.ai_features].every(value => typeof value === 'string')) throw Error('요약 문자열 항목 불일치');
  if (data.format !== 'ai-audit-summary/1' || data.tool !== tool) throw Error('요약 형식 또는 버전 불일치');
  const allowed = { 미시작: ['미확인'], 실패: ['미확인'], 부분: ['미확인', '있음'], 완료: ['없음', '있음'] };
  if (!Object.hasOwn(allowed, data.status) || !allowed[data.status].includes(data.ai_features)) throw Error('상태와 AI 기능 불일치');
  if (data.provisional !== (data.status === '부분')) throw Error('잠정 표시 불일치');
  const count = value => Number.isSafeInteger(value) && value >= 0;
  const { modules, counts } = data;
  if (data.status === '미시작' ? modules !== null : !keys(modules, ['requested', 'completed', 'missing']) ||
      !Object.values(modules).every(count) || !modules.requested || modules.completed + modules.missing !== modules.requested ||
      (data.status === '완료' && modules.missing) || (data.status === '부분' && !modules.missing) ||
      (data.status === '실패' && modules.completed)) throw Error('모듈 수 불일치');
  if (data.ai_features !== '있음' ? counts !== null : !keys(counts, levels) ||
      !levels.every(level => keys(counts[level], judgments) && Object.values(counts[level]).every(count))) throw Error('집계 불일치');
  const findings = counts && levels.flatMap(level => Object.values(counts[level])).reduce((a, b) => a + b);
  if (findings !== null && !count(findings)) throw Error('집계 불일치');
  return { status: data.status, findings, features: null };
}

module.exports = Object.assign(checkReport, { checkShort, checkSummary });
if (require.main === module) {
  try {
    const text = readFileSync(process.argv[2] || 0, 'utf8').replaceAll('\r\n', '\n');
    const check = text.includes('ai-audit-summary/') ? checkSummary : /^## /m.test(text) ? checkReport : checkShort;
    const result = check(text);
    console.log('서식 확인 · ' + result.status + ' · 발견 ' + result.findings + '건 · 기능 ' + result.features + '행');
  } catch (error) {
    console.error(error.code ? '리포트를 읽을 수 없습니다.' : error.message);
    process.exitCode = 1;
  }
}

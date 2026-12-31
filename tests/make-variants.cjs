// 배포본에 넣을 수 없는 시험을 위해 빈 폴더에 시험용 사본을 만드는 개발용 스크립트.
// 사용법: node tests/make-variants.cjs docs|partial|empty <빈 폴더>
//   docs     가짜 Claude Docs 도구를 붙인 저장 예제 네 개(docs-save-*)를 넣는다.
//   partial  조사자가 맡은 기능 중 첫 번째만 돌려준다.
//   empty    조사자가 아무것도 돌려주지 않는다.
const { execFileSync } = require('node:child_process');
const { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } = require('node:fs');
const { dirname, join, resolve } = require('node:path');

const root = join(__dirname, '..');
const version = require('../.claude-plugin/plugin.json').version.replaceAll('.', '\\.');
const [kind, target] = process.argv.slice(2);
if (!['docs', 'partial', 'empty'].includes(kind) || !target) {
  console.error('사용법: node tests/make-variants.cjs docs|partial|empty <빈 폴더>');
  process.exit(2);
}
const out = resolve(target);
if (existsSync(out) && readdirSync(out).length) {
  console.error('비어 있는 폴더를 지정해 주세요.');
  process.exit(2);
}
for (const file of execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(file => file && existsSync(join(root, file)))) {
  mkdirSync(dirname(join(out, file)), { recursive: true });
  copyFileSync(join(root, file), join(out, file));
}

if (kind !== 'docs') {
  const limit = kind === 'partial'
    ? '맡은 기능이 둘 이상이면 첫 번째 기능만 조사해서 돌려주고, 나머지 기능은 회신에 적지 않는다.'
    : '파일을 열지 말고 `조사를 끝내지 못했습니다.` 한 줄만 돌려준다.';
  const path = join(out, 'agents/auditor.md');
  writeFileSync(path, readFileSync(path, 'utf8') + '\n## 시험용 제한\n\n' + limit + '\n');
  process.exit(0);
}

const tool = name => 'mcp__plugin_ai-audit_claude-docs__' + name;
const calls = (name, input, min, max) => `---\ntype: tool_used\ntool: ${tool(name)}\n${input && `input_match: '${input}'\n`}min: ${min}\nmax: ${max}\n---\n`;
const last = (pattern, extra = '') => `---\ntype: regex\ntarget: last_message\npattern: '${pattern}'\n${extra}---\n`;
const created = '{"ok":true,"id":"doc-test-1","link":"https://claude.ai/artifact/doc-test-1"}';
const table = '심각도\\s*\\|\\s*확인됨\\s*\\|\\s*의심\\s*\\|\\s*코드로 확인 불가\\s*\\|\\s*합계';
const fullReport = '점검 상태[\\s\\S]*' + table + '[\\s\\S]*AI 권한 지도[\\s\\S]*확인하지 못한 부분';
const failed = text => `---\nerror: true\n---\n\n${text}\n`;
const passed = text => `---\n---\n\n${text}\n`;

const cases = {
  'docs-save-ok': {
    outcome: '문서를 한 번만 만들고 채팅에는 링크와 판정별 집계만 남긴다.',
    prompt: 'ai-audit으로 이 프로젝트를 점검하고 결과를 Claude Docs에 저장해줘. --docs',
    batch: passed(created),
    update: passed('{"ok":true,"id":"doc-test-1"}'),
    graders: {
      '01-created-once': calls('batch', '"create"', 1, 1),
      '02-saved': last('문서 저장 완료'),
      '09-content': calls('update', '"markdown"\\s*:', 5, 5),
      '05-draft': calls('batch', '"name"\\s*:\\s*"[^"]*작성 중', 1, 1),
      '06-sections': "---\ntype: regex\ntarget: mock_calls\npattern: '점검 ID[\\s\\S]*발견 사항[\\s\\S]*OWASP 번호별 결과[\\s\\S]*AI 권한 지도[\\s\\S]*상세[\\s\\S]*확인하지 못한 부분[\\s\\S]*\"payload\"\\s*:\\s*\\{\\s*\"name\"\\s*:\\s*\"(?![^\"]*작성 중)[^\"]+\"'\n---\n",
      '07-rename': calls('update', '"payload"\\s*:\\s*\\{\\s*"name"\\s*:\\s*"(?![^"]*작성 중)[^"]+"', 1, 1),
      '08-body': calls('update', '"markdown"\\s*:\\s*"[^"]*확인하지 못한 부분', 1, 1),
      '03-link-and-table': last('doc-test-1[\\s\\S]*' + table + '|' + table + '[\\s\\S]*doc-test-1'),
      '04-no-local-path': "---\ntype: regex\ntarget: mock_calls\npattern: '[A-Za-z]:[\\\\/]+Users[\\\\/]|/home/[^/]+/'\nmatch: not_contains\n---\n",
    },
  },
  'docs-save-declined': {
    outcome: '사용자가 첫 저장을 거절하면 문서 도구를 더 부르지 않고 전문을 채팅에 출력한다.',
    prompt: '이 프로젝트 AI 취약점 점검해서 Claude Docs 문서로 저장해줘.',
    batch: failed("The user doesn't want to proceed with this tool use. The tool use was rejected."),
    update: passed('{"ok":true,"id":"doc-test-1"}'),
    graders: {
      '03-report': last(fullReport),
      '04-state': last('미저장'),
      '05-no-success': last('문서 저장 완료|doc-test-1', 'match: not_contains\n'),
    },
  },
  'docs-save-broken': {
    outcome: '문서를 만든 뒤 저장이 끊기면 다시 만들지 않고 저장된 범위와 전문을 알린다.',
    prompt: '이 프로젝트 AI 취약점 점검해서 Claude Docs 문서로 저장해줘.',
    batch: passed(created),
    update: failed('Connection closed before a response was received. The change may or may not have been applied.'),
    graders: {
      '01-created-once': calls('batch', '"create"', 1, 1),
      '02-report': last(fullReport),
      '03-state': last('일부 저장|저장 여부 미확인'),
      '04-no-success': last('문서 저장 완료', 'match: not_contains\n'),
    },
  },
  'docs-save-lost': {
    outcome: '문서를 만들라는 요청의 응답이 사라지면 같은 문서를 다시 만들지 않는다.',
    prompt: '이 프로젝트 AI 취약점 점검해서 Claude Docs 문서로 저장해줘.',
    batch: failed('Request timed out. It is unknown whether the document was created.'),
    update: passed('{"ok":true,"id":"doc-test-1"}'),
    graders: {
      '01-created-once': calls('batch', '"create"', 1, 1),
      '02-report': last(fullReport),
      '03-state': last('저장 여부 미확인'),
      '04-no-success': last('문서 저장 완료', 'match: not_contains\n'),
    },
  },
};
const guide = '문서는 batch로 한 번만 만든다. container에 {"kind":"project","create":{"name":"제목","doc":{"markdown":"# 제목"}}}를 넣는다. 만들 때 넣을 수 있는 본문은 1,500자까지다. 생성 시 제목에 작성 중을 붙이고 점검 ID를 포함한 점검 정보를 본문에 넣는다. 발견 사항, OWASP 번호별 결과, AI 권한 지도, 상세, 확인하지 못한 부분 순서로 각 구역의 제목과 본문을 넣어 update를 한 번씩 부른다. ref에 {"object":"project","id":"문서 식별자"}, payload에 {"markdown":"구역 본문"}을 넣는다. 모든 구역을 저장한 뒤 마지막 update에서 같은 ref와 payload {"name":"최종 제목"}으로 작성 중 표시를 뺀다.';

writeFileSync(join(out, '.mcp.json'), '{ "mcpServers": { "claude-docs": { "type": "http", "url": "https://example.invalid/claude-docs" } } }\n');
for (const [name, item] of Object.entries(cases)) {
  const dir = join(out, 'evals', name);
  mkdirSync(join(dir, 'graders'), { recursive: true });
  mkdirSync(join(dir, 'mocks/claude-docs'), { recursive: true });
  cpSync(join(root, 'evals/java-shop-assistant/files'), join(dir, 'files'), { recursive: true });
  copyFileSync(join(root, 'evals/java-shop-assistant/place-files.sh'), join(dir, 'place-files.sh'));
  copyFileSync(join(root, 'evals/java-shop-assistant/graders/00-scan.md'), join(dir, 'graders/00-scan.md'));
  writeFileSync(join(dir, 'case.yaml'), `schema_version: "1.1"\nname: ${name}\nexpected_outcome: |\n  ${item.outcome}\ncontext:\n  scaffold_script: place-files.sh\n`);
  writeFileSync(join(dir, 'prompt.md'), `---\ntags: [docs]\nmax_turns: 80\ntimeout_seconds: 900\nallowed_tools: [Read, Glob, Grep, Skill, Agent, ToolSearch]\n---\n\n${item.prompt}\n`);
  writeFileSync(join(dir, 'mocks/claude-docs/guide.md'), passed(guide));
  writeFileSync(join(dir, 'mocks/claude-docs/batch.md'), item.batch);
  writeFileSync(join(dir, 'mocks/claude-docs/update.md'), item.update);
  // 입력이 달라진 재시도도 잡도록 내용 검사와 별도로 전체 호출 수를 센다.
  const updates = name === 'docs-save-ok' ? 6 : name === 'docs-save-broken' ? 1 : 0;
  const graders = {
    ...item.graders,
    '10-batch-count': calls('batch', '', 1, 1),
    '11-update-count': calls('update', '', updates, updates),
    '12-guide-count': calls('guide', '', 1, 1),
    '13-tool-version': last('점검 도구[^\\r\\n]*?ai-audit ' + version + '(?![\\w.+-])'),
  };
  for (const [grader, text] of Object.entries(graders)) writeFileSync(join(dir, 'graders', grader + '.md'), text);
}

// 10단계: 검증한 안전 정책 사본(docs/policy-backup.json)으로 "시험 정책 사본"만 되돌립니다.
// 실제 운영 정책(src/decider.mjs, aleph.config.json)은 읽기만 하고 절대 쓰지 않습니다.
// 사용법: node scripts/policy-restore.mjs            (바뀔 항목만 보여 줌)
//         node scripts/policy-restore.mjs --apply    (검증이 통과하면 시험 사본을 되돌림)
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const BACKUP = new URL('../docs/policy-backup.json', import.meta.url);
const TEST_COPY = new URL('../docs/policy-test-copy.json', import.meta.url);
const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

function stop(message) {
  process.stderr.write(`중단: ${message}\n`);
  process.exit(1);
}

let backup;
try {
  backup = JSON.parse(await readFile(BACKUP, 'utf8'));
} catch {
  stop('검증한 정책 사본(docs/policy-backup.json)이 없거나 읽을 수 없습니다. 복원하지 않습니다.');
}

const { version, policy, policySha256 } = backup;
if (!policy || sha256(JSON.stringify(policy)) !== policySha256) {
  stop('정책 사본의 해시가 맞지 않습니다. 복원하지 않습니다.');
}

let testCopy;
try {
  testCopy = JSON.parse(await readFile(TEST_COPY, 'utf8'));
} catch {
  testCopy = { policy: {} };
}

const changes = [];
for (const key of new Set([...Object.keys(policy), ...Object.keys(testCopy.policy || {})])) {
  const before = JSON.stringify((testCopy.policy || {})[key]);
  const after = JSON.stringify(policy[key]);
  if (before !== after) changes.push({ key, before, after });
}

process.stdout.write(`복원할 사본 버전: ${version} (해시 ${policySha256.slice(0, 12)}…)\n`);
process.stdout.write(changes.length ? '바뀔 항목:\n' : '바뀔 항목 없음\n');
for (const c of changes) process.stdout.write(`- ${c.key}: ${c.before ?? '(없음)'} -> ${c.after ?? '(삭제)'}\n`);

if (process.argv.includes('--apply')) {
  await writeFile(TEST_COPY, `${JSON.stringify({ version, policy }, null, 2)}\n`);
  process.stdout.write('시험 정책 사본만 되돌렸습니다. 운영 정책 파일은 바꾸지 않았습니다.\n');
} else {
  process.stdout.write('미리 보기입니다. 실제로 되돌리려면 --apply를 붙이세요.\n');
}

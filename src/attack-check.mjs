// 학생의 자기 점검: 실제 배포 주소에 직접 요청을 보내 본 결과만 기록합니다(심판 판정이 아닙니다).
// 토큰, 개인키, 실명, 메모 본문은 반환하지 않습니다. 네트워크 오류도 결과 문장으로 남기고 멈추지 않습니다.
function appUrl(config) {
  let app;
  try {
    app = new URL(config.publicAppUrl);
  } catch {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }
  if (app.protocol !== 'https:' || app.username || app.password || app.search || app.hash
      || app.pathname !== '/' || app.hostname.endsWith('.example')) {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }
  return app;
}

async function probe(app, attackId, expected, path, init, ok) {
  try {
    const response = await fetch(new URL(path, app), {
      redirect: 'manual', signal: AbortSignal.timeout(10000), ...init,
      alephEvidence: { caseId: attackId, requestKey: 'probe' },
    });
    return { attackId, expected, observed: `${ok(response.status) ? '기대대로' : '기대와 다르게'} HTTP ${response.status}` };
  } catch {
    return { attackId, expected, observed: '요청을 보내지 못해 미확인(미실행)' };
  }
}

export async function runAttackChecks(config) {
  const app = appUrl(config);
  const denied = (status) => status === 401 || status === 403 || status === 404;
  const json = { 'Content-Type': 'application/json' };
  return [
    await probe(app, 'anonymous_data_json', '비로그인으로 /data.json 정적 자료 요청은 거부', '/data.json', {}, (s) => s === 404),
    await probe(app, 'anonymous_notes_read', '비로그인으로 /api/notes 조회는 거부', '/api/notes', {}, denied),
    { attackId: 'anonymous_restore', expected: '비로그인으로 /api/restore 호출은 거부', observed: 'not_run (쓰기 요청이라 격리 환경에서 보내지 않음)' },
    await probe(app, 'anonymous_device_status', '비로그인으로 /api/device 조회는 거부', '/api/device', {}, denied),
    await probe(app, 'anonymous_ops_summary', '비로그인으로 /api/ops 조회는 거부', '/api/ops', {}, denied),
  ];
}

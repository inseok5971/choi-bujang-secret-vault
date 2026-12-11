// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// 요청 계약(docs/DECIDER_REQUEST.md)의 이름만 읽습니다. role·identity·device 객체는 읽지 않습니다.
export const RULE_IDS = Object.freeze(['starter.deny', 'device_registered', 'step_up_required', 'resource_zone']);

// 학생 자료실에서 열어 둔 구역(내 메모)만 허용합니다. 소유자 확인은 최종 API(api/notes.js, RLS)가 한 번 더 합니다.
const ZONES = [
  { method: 'POST', route: 'POST /notes' },
  { method: 'GET', route: 'GET /notes/:id' },
  { method: 'PUT', route: 'PUT /notes/:id' },
  { method: 'PATCH', route: 'PATCH /notes/:id' },
  { method: 'DELETE', route: 'DELETE /notes/:id' },
  { method: 'POST', route: 'POST /restore' },
];
const PATH_PATTERN = /^\/(notes(\/[A-Za-z0-9_-]{1,64})?|restore)$/;

function zoneAllowed(request) {
  if (request.service !== 'notes') return false;
  if (typeof request.path !== 'string' || !PATH_PATTERN.test(request.path)) return false;
  return ZONES.some((z) => z.method === request.method && z.route === request.route);
}

function anomalyCount(request) {
  const signals = request.signals || {};
  let n = 0;
  if (signals.region === 'foreign') n += 1;
  if (signals.network === 'unusual') n += 1;
  if (Number.isInteger(signals.hour) && (signals.hour < 6 || signals.hour >= 23)) n += 1;
  const events = Array.isArray(request.recentEvents) ? request.recentEvents : [];
  if (events.some((e) => e && e.kind === 'risk_signal' && e.count >= 5)) n += 1;
  return n;
}

export async function decide(request) {
  const base = { schema: 'aleph.decision.v1', requestId: request.requestId };
  if (request.deviceRegistered !== true) {
    return { ...base, decision: 'deny', reasonCode: 'device_not_registered', ruleIds: ['device_registered'] };
  }
  if (!zoneAllowed(request)) {
    return { ...base, decision: 'deny', reasonCode: 'resource_not_allowed', ruleIds: ['resource_zone'] };
  }
  const stepUp = request.stepUp || {};
  const fresh = stepUp.verified === true && Number.isInteger(stepUp.authAgeSeconds) && stepUp.authAgeSeconds <= 300;
  if (anomalyCount(request) >= 2 && !fresh) {
    return { ...base, decision: 'step_up', reasonCode: 'step_up_required', ruleIds: ['step_up_required'] };
  }
  return { ...base, decision: 'allow', reasonCode: 'approved', ruleIds: ['device_registered'] };
}

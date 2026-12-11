// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// 요청 계약(docs/DECIDER_REQUEST.md)의 이름만 읽습니다. role·identity·device 객체는 읽지 않습니다.
export const RULE_IDS = Object.freeze(['starter.deny', 'device_registered', 'step_up_required']);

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
  const stepUp = request.stepUp || {};
  const fresh = stepUp.verified === true && Number.isInteger(stepUp.authAgeSeconds) && stepUp.authAgeSeconds <= 300;
  if (anomalyCount(request) >= 2 && !fresh) {
    return { ...base, decision: 'step_up', reasonCode: 'step_up_required', ruleIds: ['step_up_required'] };
  }
  return { ...base, decision: 'allow', reasonCode: 'approved', ruleIds: ['device_registered'] };
}

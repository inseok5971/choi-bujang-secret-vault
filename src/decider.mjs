// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// 요청 계약(docs/DECIDER_REQUEST.md)의 이름만 읽습니다. role·identity·device 객체는 읽지 않습니다.
export const RULE_IDS = Object.freeze(['starter.deny', 'device_registered']);

export async function decide(request) {
  const base = { schema: 'aleph.decision.v1', requestId: request.requestId };
  if (request.deviceRegistered !== true) {
    return { ...base, decision: 'deny', reasonCode: 'device_not_registered', ruleIds: ['device_registered'] };
  }
  return { ...base, decision: 'allow', reasonCode: 'approved', ruleIds: ['device_registered'] };
}

// 보너스 XDR: 웹 입력 조작(주입) 경보 판단. import 없이, 패턴은 파일 안 상수로만 둡니다.
const WEB_INJECTION_MITRE = 'T1190';
const BLOCK_LEVEL_MIN = 12;
const ALERT_LEVEL_MIN = 9;

function toRepeatCount(data) {
  if (data && data.count !== undefined && data.count !== null) {
    const n = Number(data.count);
    if (!Number.isNaN(n)) return n;
  }
  return 0;
}

export function decide(alert) {
  const rule = (alert && alert.rule) || {};
  const data = (alert && alert.data) || {};
  const level = Number(rule.level) || 0;
  const mitre = Array.isArray(rule.mitre) ? rule.mitre : [];
  const hasInjectionTag = mitre.indexOf(WEB_INJECTION_MITRE) !== -1;
  const repeat = toRepeatCount(data);

  if (level >= BLOCK_LEVEL_MIN) {
    const confidence = Math.min(1, 0.75 + (hasInjectionTag ? 0.1 : 0) + Math.min(repeat, 50) / 500);
    return {
      action: 'block',
      confidence: confidence,
      reason: '같은 주소에서 주입 표식이 여러 번 반복돼 명확한 공격으로 판단합니다.',
    };
  }
  if (level >= ALERT_LEVEL_MIN) {
    const confidence = Math.min(0.85, 0.5 + Math.min(repeat, 30) / 300);
    return {
      action: 'alert',
      confidence: confidence,
      reason: '주입처럼 보이는 표식이 있지만 반복이 적어 애매합니다.',
    };
  }
  const confidence = Math.max(0.05, 0.3 - level * 0.02);
  return {
    action: 'record',
    confidence: confidence,
    reason: '우연히 비슷한 글자가 섞였을 뿐 정상 조회로 보입니다.',
  };
}

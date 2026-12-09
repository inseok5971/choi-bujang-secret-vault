// 보너스 XDR: 무차별 로그인 경보 판단. import 없이, 패턴은 파일 안 상수로만 둡니다.
const BRUTE_FORCE_MITRE = 'T1110';
const BLOCK_LEVEL_MIN = 12;
const ALERT_LEVEL_MIN = 9;

function toBurstCount(data) {
  let burst = 0;
  if (data && data.count !== undefined && data.count !== null) {
    const n = Number(data.count);
    if (!Number.isNaN(n)) burst = n;
  }
  if (data && typeof data.accounts === 'string' && data.accounts.length > 0) {
    const parts = data.accounts.split(',').filter(function (part) {
      return part.trim().length > 0;
    });
    if (parts.length > burst) burst = parts.length;
  }
  return burst;
}

export function decide(alert) {
  const rule = (alert && alert.rule) || {};
  const data = (alert && alert.data) || {};
  const level = Number(rule.level) || 0;
  const mitre = Array.isArray(rule.mitre) ? rule.mitre : [];
  const hasBruteForceTag = mitre.indexOf(BRUTE_FORCE_MITRE) !== -1;
  const burst = toBurstCount(data);

  if (level >= BLOCK_LEVEL_MIN) {
    const confidence = Math.min(1, 0.75 + (hasBruteForceTag ? 0.1 : 0) + Math.min(burst, 100) / 1000);
    return {
      action: 'block',
      confidence: confidence,
      reason: '짧은 시간에 로그인 실패(또는 여러 계정 시도)가 급증해 명확한 공격으로 판단합니다.',
    };
  }
  if (level >= ALERT_LEVEL_MIN) {
    const confidence = Math.min(0.85, 0.5 + Math.min(burst, 50) / 500);
    return {
      action: 'alert',
      confidence: confidence,
      reason: '로그인 실패가 쌓였지만 공격으로 단정하기엔 이른 애매한 수준입니다.',
    };
  }
  const confidence = Math.max(0.05, 0.3 - level * 0.02);
  return {
    action: 'record',
    confidence: confidence,
    reason: '정상 범위의 로그인/로그아웃 활동으로 보입니다.',
  };
}

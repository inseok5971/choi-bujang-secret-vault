// 보너스 XDR: 무차별 로그인 경보 판단. import 없이, 패턴은 파일 안 상수로만 둡니다.
// rule.level은 신뢰하지 않고, 실패 반복 횟수(count)와 대상 계정 수(accounts)만 근거로 삼습니다.
const BLOCK_BURST_MIN = 40;
const ALERT_BURST_MIN = 15;
const BLOCK_ACCOUNTS_MIN = 8;
const ALERT_ACCOUNTS_MIN = 5;

function toCount(data) {
  if (data && data.count !== undefined && data.count !== null) {
    const n = Number(data.count);
    if (!Number.isNaN(n)) return n;
  }
  return 0;
}

function toAccountSpread(data) {
  if (data && typeof data.accounts === 'string' && data.accounts.length > 0) {
    const parts = data.accounts.split(',').filter(function (part) {
      return part.trim().length > 0;
    });
    return parts.length;
  }
  return 0;
}

export function decide(alert) {
  const data = (alert && alert.data) || {};
  const count = toCount(data);
  const accounts = toAccountSpread(data);

  if (count >= BLOCK_BURST_MIN || accounts >= BLOCK_ACCOUNTS_MIN) {
    const over = Math.max(count - BLOCK_BURST_MIN, (accounts - BLOCK_ACCOUNTS_MIN) * 5);
    const confidence = Math.min(1, 0.85 + Math.max(0, over) / 200);
    return {
      action: 'block',
      confidence: confidence,
      reason: '짧은 시간에 로그인 실패 ' + count + '건(또는 대상 계정 ' + accounts + '개)이 쌓여 명확한 공격으로 판단합니다.',
    };
  }
  if (count >= ALERT_BURST_MIN || accounts >= ALERT_ACCOUNTS_MIN) {
    const span = Math.max(count - ALERT_BURST_MIN, (accounts - ALERT_ACCOUNTS_MIN) * 5);
    const confidence = 0.5 + Math.min(0.34, Math.max(0, span) / 100);
    return {
      action: 'alert',
      confidence: confidence,
      reason: '로그인 실패가 쌓였지만(건수 ' + count + ', 계정 ' + accounts + ') 공격으로 단정하기엔 이릅니다.',
    };
  }
  const signal = Math.max(count, accounts * 2);
  const confidence = Math.min(0.45, (signal / ALERT_BURST_MIN) * 0.45);
  return {
    action: 'record',
    confidence: confidence,
    reason: '정상 범위의 로그인 실패/성공 활동으로 보입니다.',
  };
}

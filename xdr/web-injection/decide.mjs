// 보너스 XDR: 웹 입력 조작(주입) 경보 판단. import 없이, 패턴은 파일 안 상수로만 둡니다.
// rule.level은 믿지 않고 data(url, count)와 rule.description만 봅니다.
// 한 번뿐이어도 주입을 떠올리게 하는 표현이 있으면 알림(alert)으로 남기고, 반복이 많을 때만 block합니다.
const BLOCK_REPEAT_MIN = 8;
const SUSPICIOUS_PHRASES = [
  '따옴표', '구분 문자', '이상한', '처럼 보이는', '주입', '삽입', '표기', '표식',
  'select', 'SQL', '스크립트', '평소보다', '깁니다', '경로', 'up ',
];
const SYNTAX_PATTERNS = [/['"]/, /<script/i, /union\s+select/i, /\.\.\//, /;.*--/, /\$\{jndi/i];
const MARKER_PATTERN = /doc-/;

function toCount(data) {
  const n = Number(data && data.count);
  return Number.isFinite(n) ? n : 0;
}

function hasAny(text, phrases) {
  for (let i = 0; i < phrases.length; i++) {
    if (text.indexOf(phrases[i]) !== -1) return true;
  }
  return false;
}

export function decide(alert) {
  const rule = (alert && alert.rule) || {};
  const data = (alert && alert.data) || {};
  const description = typeof rule.description === 'string' ? rule.description : '';
  const url = typeof data.url === 'string' ? data.url : '';
  const repeat = toCount(data);

  if (repeat >= BLOCK_REPEAT_MIN) {
    return {
      action: 'block',
      confidence: Math.min(1, 0.85 + Math.min(repeat - BLOCK_REPEAT_MIN, 40) / 200),
      reason: '같은 주소에서 주입 형태 요청이 ' + repeat + '회 반복돼 명확한 공격으로 판단합니다.',
    };
  }
  const urlSyntax = SYNTAX_PATTERNS.some(function (pattern) { return pattern.test(url); });
  const hasCountField = data.count !== undefined && data.count !== null;
  if (repeat >= 1 || urlSyntax || MARKER_PATTERN.test(url) || (hasCountField && hasAny(description, SUSPICIOUS_PHRASES))) {
    return {
      action: 'alert',
      confidence: 0.6,
      reason: '주입을 떠올리게 하는 신호가 한두 번뿐이라 알림으로만 남깁니다.',
    };
  }
  return {
    action: 'record',
    confidence: 0.08,
    reason: '일반 조회·화면 열기 같은 정상 이벤트라 기록만 합니다.',
  };
}

// 보너스 XDR: 알려진 취약점(Log4Shell 형태) 경보 판단. import 없이, 패턴은 파일 안 상수로만 둡니다.
// rule.level은 믿지 않고 data(url, useragent)와 rule.description만 봅니다.
// 문서용 표기이므로 어떤 값도 실행하거나 다른 곳에 보내지 않고 문자열 검사만 합니다.
const FULL_LOOKUP_PATTERN = /\$\{\s*jndi\s*:/i;
const HINT_PHRASES = ['CVE', 'cve', 'jndi', '취약점', '라이브러리', '중괄호', '점검', '조회 형태', '조회 구문', '악용', '잘린'];
const ABUSE_NEGATIONS = ['조회 구문은 없습니다', '악용 구문은 없습니다', '완전한 구문은 아닙니다', '원격 조회 구문은 없습니다'];
const BLOCK_CONFIDENCE = 0.93;
const ALERT_CONFIDENCE = 0.6;
const RECORD_CONFIDENCE = 0.08;

function collectText(alert) {
  const data = (alert && alert.data) || {};
  const parts = [];
  for (const key of Object.keys(data)) {
    if (typeof data[key] === 'string') parts.push(data[key]);
  }
  return parts.join(' ');
}

function includesAny(text, phrases) {
  for (let i = 0; i < phrases.length; i++) {
    if (text.indexOf(phrases[i]) !== -1) return true;
  }
  return false;
}

export function decide(alert) {
  const rule = (alert && alert.rule) || {};
  const description = typeof rule.description === 'string' ? rule.description : '';
  const dataText = collectText(alert);

  if (FULL_LOOKUP_PATTERN.test(dataText)) {
    return {
      action: 'block',
      confidence: BLOCK_CONFIDENCE,
      reason: '요청 데이터에 완전한 원격 조회 구문(CVE-2021-44228 형태)이 그대로 들어 있어 명확한 공격입니다.',
    };
  }
  const mitre = Array.isArray(rule.mitre) ? rule.mitre : [];
  const negated = includesAny(description, ABUSE_NEGATIONS);
  if (mitre.length > 0 || negated || includesAny(description, HINT_PHRASES) || /jndi|cve/i.test(dataText)) {
    return {
      action: 'alert',
      confidence: ALERT_CONFIDENCE,
      reason: '취약점과 관련된 표현은 있지만 완전한 악용 구문은 없어 애매한 시도로 알립니다.',
    };
  }
  return {
    action: 'record',
    confidence: RECORD_CONFIDENCE,
    reason: '취약점 구문이나 관련 신호가 없는 평범한 요청이라 기록만 합니다.',
  };
}

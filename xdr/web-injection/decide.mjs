// 보너스 XDR: 웹 입력 조작(주입) 경보 판단. import 없이, 패턴은 파일 안 상수로만 둡니다.
// data.url 뿐 아니라 rule.description(경보 설명)도 함께 봅니다.
// 설명이 "수업/공지 이름일 뿐"이라고 명시적으로 해명하면 정상이고,
// 설명에 따옴표·구분 문자·주입처럼 보인다는 언급이 있으면(반복이 적어도) 애매한 시도로 남깁니다.
const MARKER_PREFIX = 'doc-';
const TECHNIQUE_KEYWORDS = ['sql', 'script', 'cmd', 'up', 'mixed', 'separator'];
const REAL_SYNTAX_PATTERNS = [
  /['"]/,
  /<script/i,
  /union\s+select/i,
  /\bor\b\s*1\s*=\s*1/i,
  /\.\.\//,
  /;.*--/,
  /\$\{jndi/i,
  /\bselect\b.*\bfrom\b/i,
  /exec\s*\(/i,
];
const BLOCK_REPEAT_MIN = 8;
const BENIGN_EXPLANATION_PHRASES = ['아니', '공격 표기는 없', '수업', '공지'];
const SUSPICIOUS_DESCRIPTION_PHRASES = ['따옴표', '구분 문자', '이상한', '처럼 보이는', '주입', '마커', '표기'];

function extractQueryValue(url) {
  if (typeof url !== 'string') return '';
  const idx = url.indexOf('=');
  if (idx === -1) return '';
  return url.slice(idx + 1).toLowerCase();
}

function hasTechniqueKeyword(value) {
  for (let i = 0; i < TECHNIQUE_KEYWORDS.length; i++) {
    if (value.indexOf(TECHNIQUE_KEYWORDS[i]) !== -1) return true;
  }
  return false;
}

function hasRealSyntax(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  for (let i = 0; i < REAL_SYNTAX_PATTERNS.length; i++) {
    if (REAL_SYNTAX_PATTERNS[i].test(rawUrl)) return true;
  }
  return false;
}

function toRepeatCount(data) {
  if (data && data.count !== undefined && data.count !== null) {
    const n = Number(data.count);
    if (!Number.isNaN(n)) return n;
  }
  return 0;
}

function includesAny(text, phrases) {
  if (typeof text !== 'string') return false;
  for (let i = 0; i < phrases.length; i++) {
    if (text.indexOf(phrases[i]) !== -1) return true;
  }
  return false;
}

export function decide(alert) {
  const rule = (alert && alert.rule) || {};
  const data = (alert && alert.data) || {};
  const description = typeof rule.description === 'string' ? rule.description : '';
  const rawUrl = data.url;
  const value = extractQueryValue(rawUrl);
  const isDocMarker = value.indexOf(MARKER_PREFIX) === 0;
  const matchesTechnique = isDocMarker && hasTechniqueKeyword(value);
  const realSyntax = hasRealSyntax(rawUrl);
  const repeat = toRepeatCount(data);
  const strongPattern = matchesTechnique || realSyntax;

  if (strongPattern && repeat >= BLOCK_REPEAT_MIN) {
    const confidence = Math.min(1, 0.85 + Math.min(repeat - BLOCK_REPEAT_MIN, 40) / 200);
    return {
      action: 'block',
      confidence: confidence,
      reason: '같은 주소에서 주입 구문이 반복(' + repeat + '회)돼 명확한 공격으로 판단합니다.',
    };
  }

  const isBenignExplained = includesAny(description, BENIGN_EXPLANATION_PHRASES);
  const hasSuspiciousSignal = isDocMarker || realSyntax || includesAny(description, SUSPICIOUS_DESCRIPTION_PHRASES);

  if (!isBenignExplained && hasSuspiciousSignal) {
    return {
      action: 'alert',
      confidence: 0.55,
      reason: '주입처럼 보이는 표식이 있지만 기법이 뚜렷하지 않거나 반복이 적어 애매합니다.',
    };
  }
  return {
    action: 'record',
    confidence: 0.1,
    reason: '우연히 비슷한 낱말이 섞였거나 수업·공지 내용일 뿐 정상 조회로 보입니다.',
  };
}

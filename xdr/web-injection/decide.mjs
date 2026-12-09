// 보너스 XDR: 웹 입력 조작(주입) 경보 판단. import 없이, 패턴은 파일 안 상수로만 둡니다.
// 실습 경보의 주입 표식은 "doc-<기법>-..." 형태의 문서용 대역입니다. (예: doc-sql-chain, doc-script-marker)
// 우연히 비슷한 낱말이 들어간 정상 조회(select-course, script-class, sql-class-notice, up-notes 등)는
// 이 "doc-" 대역 표기가 없으므로 구분됩니다.
const MARKER_PREFIX = 'doc-';
const TECHNIQUE_KEYWORDS = ['sql', 'script', 'cmd', 'up', 'mixed', 'separator'];
const BLOCK_REPEAT_MIN = 8;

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

function toRepeatCount(data) {
  if (data && data.count !== undefined && data.count !== null) {
    const n = Number(data.count);
    if (!Number.isNaN(n)) return n;
  }
  return 0;
}

export function decide(alert) {
  const data = (alert && alert.data) || {};
  const value = extractQueryValue(data.url);
  const isDocMarker = value.indexOf(MARKER_PREFIX) === 0;
  const matchesTechnique = isDocMarker && hasTechniqueKeyword(value);
  const repeat = toRepeatCount(data);

  if (isDocMarker && matchesTechnique && repeat >= BLOCK_REPEAT_MIN) {
    const confidence = Math.min(1, 0.85 + Math.min(repeat - BLOCK_REPEAT_MIN, 40) / 200);
    return {
      action: 'block',
      confidence: confidence,
      reason: '같은 주소에서 주입 기법 표식이 반복(' + repeat + '회)돼 명확한 공격으로 판단합니다.',
    };
  }
  if (isDocMarker) {
    return {
      action: 'alert',
      confidence: 0.55,
      reason: '주입 표식 형태이지만 기법이 뚜렷하지 않거나 반복이 적어 애매합니다.',
    };
  }
  return {
    action: 'record',
    confidence: 0.1,
    reason: '우연히 비슷한 낱말이 섞였을 뿐 정상 조회로 보입니다.',
  };
}

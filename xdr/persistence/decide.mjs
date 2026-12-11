// 보너스 XDR: 다시 켜도 남도록 심긴 서비스·예약 작업 경보 판단. import 없이, 패턴은 파일 안 상수로만 둡니다.
// rule.level은 믿지 않고 설명과 data만 봅니다. 점수가 높으면 block, 애매하면 alert, 정상이면 record입니다.
const STRONG_SIGNALS = [
  ['서명 없', 2],
  ['서명이 없', 2],
  ['평소 목록에 없', 2],
  ['다시 켜도 남도록', 2],
  ['임의 문자열', 2],
  ['임시 폴더', 1],
  ['임시 파일', 1],
  ['처음 보는', 1],
  ['수업 시간 밖', 1],
  ['연속', 1],
  ['추가됐', 1],
  ['바뀌었', 1],
  ['함께', 1],
  ['시작 프로그램과 예약 작업', 1],
];
const WEAKENING_SIGNALS = [
  ['서비스 등록은 없습니다', 2],
  ['실행된 기록은 없습니다', 2],
  ['설명만', 2],
  ['실행 파일은 그대로', 2],
];
const BENIGN_PHRASES = [
  '평소 시각에 그대로', '읽기만', '서명된 채', '평소 저장소', '로그아웃', '로그인했습니다',
  '마쳤습니다', '열렸습니다', '끝났습니다',
];
const BLOCK_SCORE = 3;

function scoreOf(text, table) {
  let total = 0;
  for (let i = 0; i < table.length; i++) {
    if (text.indexOf(table[i][0]) !== -1) total += table[i][1];
  }
  return total;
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
  const pathText = typeof data.path === 'string' ? data.path : '';
  const text = description + ' ' + (pathText.indexOf('\\Temp\\') !== -1 ? '임시 폴더' : '');
  const score = scoreOf(text, STRONG_SIGNALS) - scoreOf(text, WEAKENING_SIGNALS);

  if (score >= BLOCK_SCORE) {
    return {
      action: 'block',
      confidence: Math.min(1, 0.85 + (score - BLOCK_SCORE) * 0.03),
      reason: '서명 없음·임시 폴더·평소 목록에 없음 같은 신호가 겹쳐 다시 켜도 남는 명확한 심기로 판단합니다.',
    };
  }
  const mitre = Array.isArray(rule.mitre) ? rule.mitre : [];
  if (mitre.length > 0 && !hasAny(description, BENIGN_PHRASES)) {
    return {
      action: 'alert',
      confidence: 0.6,
      reason: '서비스·예약 작업 관련 변화는 있지만 신호가 약해 애매한 시도로 알립니다.',
    };
  }
  return {
    action: 'record',
    confidence: 0.08,
    reason: '평소 동작이거나 읽기·정상 종료 같은 정상 이벤트라 기록만 합니다.',
  };
}

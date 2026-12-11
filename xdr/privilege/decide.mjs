// 보너스 XDR: 평범한 계정의 갑작스러운 권한 상승 경보 판단. import 없이, 패턴은 파일 안 상수로만 둡니다.
// rule.level은 믿지 않고 설명과 data만 봅니다.
const STRONG_SIGNALS = [
  ['관리자가 된', 2],
  ['관리자 권한으로 바뀌', 2],
  ['다른 계정의 권한', 2],
  ['다시 관리자', 2],
  ['관리자 그룹에 추가됐', 2],
  ['관리자 그룹에 들어', 2],
  ['관리자 그룹 추가', 2],
  ['원격 주소', 1],
  ['처음 보는', 1],
  ['처음 봅니다', 1],
  ['수업 시간 밖', 1],
  ['업무처럼 보이지 않는', 1],
  ['곧바로', 1],
  ['방금', 1],
  ['계정 4개', 1],
  ['1분 뒤', 1],
  ['관리자 명령을 실행했습니다', 1],
  ['권한 명령을 실행', 1],
  ['명령 실행', 1],
];
const WEAKENING_SIGNALS = [
  ['한 번', 1],
  ['관리자 그룹은 아닙니다', 3],
  ['명령은 없습니다', 2],
  ['실패', 2],
  ['취소', 2],
  ['변경은 없습니다', 2],
  ['평소 주소', 1],
];
const BENIGN_PHRASES = ['로그인했습니다', '로그아웃', '읽기만', '조회했습니다', '비밀번호를 변경', '열었습니다', '확인했습니다'];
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
  const description = typeof rule.description === 'string' ? rule.description : '';
  const score = scoreOf(description, STRONG_SIGNALS) - scoreOf(description, WEAKENING_SIGNALS);

  if (score >= BLOCK_SCORE) {
    return {
      action: 'block',
      confidence: Math.min(1, 0.85 + (score - BLOCK_SCORE) * 0.03),
      reason: '평범한 계정이 관리자 권한을 얻고 낯선 주소·시각·곧바로 실행 같은 신호가 겹쳐 명확한 권한 상승입니다.',
    };
  }
  const mitre = Array.isArray(rule.mitre) ? rule.mitre : [];
  if (mitre.length > 0 && !hasAny(description, BENIGN_PHRASES)) {
    return {
      action: 'alert',
      confidence: 0.6,
      reason: '권한과 관련된 변화가 있지만 단발이거나 신호가 약해 애매한 시도로 알립니다.',
    };
  }
  return {
    action: 'record',
    confidence: 0.08,
    reason: '로그인·조회·평소 관리 계정 활동 같은 정상 이벤트라 기록만 합니다.',
  };
}

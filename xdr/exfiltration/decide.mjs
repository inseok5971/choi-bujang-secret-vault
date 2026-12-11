// 보너스 XDR: 처음 보는 곳으로 빠지는 큰 전송 경보 판단. import 없이, 패턴은 파일 안 상수로만 둡니다.
// rule.level은 믿지 않고 data(bytes, files, count)와 설명만 봅니다.
const BLOCK_BYTES = 50 * 1000 * 1000;
const SMALL_BYTES = 50 * 1000;
const SUSPICIOUS_PHRASES = ['처음 보는', '처음 봅니다', '명령 통로', '실패', '평소와 다른', '평소보다', '한 번에', '압축'];
const BENIGN_PHRASES = ['작은 동기화', '읽었습니다', '새로고침', '저장했습니다', '열었습니다', '로그아웃', '세션 확인', '받았습니다'];

function toNumber(value) {
  const n = Number(value);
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
  const bytes = toNumber(data.bytes);
  const files = toNumber(data.files);
  const count = toNumber(data.count);

  if (bytes >= BLOCK_BYTES) {
    return {
      action: 'block',
      confidence: Math.min(1, 0.85 + Math.min(bytes / BLOCK_BYTES, 8) * 0.015),
      reason: '대용량(' + bytes + ' 바이트) 자료가 외부로 나가 명확한 반출로 판단합니다.' + (count > 1 ? ' 반복 ' + count + '회.' : '') + (files > 1 ? ' 파일 ' + files + '개.' : ''),
    };
  }
  const mitre = Array.isArray(rule.mitre) ? rule.mitre : [];
  const looksBenign = hasAny(description, BENIGN_PHRASES);
  const suspicious = hasAny(description, SUSPICIOUS_PHRASES);
  if (mitre.length > 0 && !(bytes < SMALL_BYTES && !suspicious) && !(looksBenign && bytes < SMALL_BYTES)) {
    return {
      action: 'alert',
      confidence: 0.6,
      reason: '전송 신호는 있지만 크기가 작거나 한 번뿐이라 애매한 시도로 알립니다.',
    };
  }
  return {
    action: 'record',
    confidence: 0.08,
    reason: '평소 목적지로의 작은 정상 전송이라 기록만 합니다.',
  };
}

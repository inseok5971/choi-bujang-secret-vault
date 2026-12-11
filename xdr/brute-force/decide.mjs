// 보너스 XDR: 무차별 로그인 경보 판단. import 없이, 패턴은 파일 안 상수로만 둡니다.
// rule.level은 믿지 않고 data(count, accounts)와 rule.description만 봅니다.
const COUNT_PATTERN = /(\d+)\s*건/;
const ACCOUNT_COUNT_PATTERN = /계정\s*(\d+)\s*개/;
const FAILURE_PHRASE = '실패';
const VARIANT_PHRASES = ['한 글자씩 바꿔', '계정 이름을 바꿔'];
const SPRAY_PHRASES = ['여러 계정', '서로 다른 계정'];
const SAME_PASSWORD_PHRASE = '같은 비밀번호';

const BLOCK_COUNT = 15;
const BLOCK_ACCOUNTS = 5;
const ALERT_COUNT = 3;

function numberFrom(text, pattern) {
  const match = pattern.exec(text);
  if (!match) return 0;
  const n = Number(match[1]);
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

  let count = Number(data.count);
  if (!Number.isFinite(count)) count = 0;
  count = Math.max(count, numberFrom(description, COUNT_PATTERN));

  let accounts = 0;
  if (typeof data.accounts === 'string') {
    accounts = data.accounts.split(',').filter(function (name) { return name.trim().length > 0; }).length;
  }
  accounts = Math.max(accounts, numberFrom(description, ACCOUNT_COUNT_PATTERN));
  if (description.indexOf(SAME_PASSWORD_PHRASE) !== -1 && hasAny(description, SPRAY_PHRASES) && accounts < BLOCK_ACCOUNTS) {
    accounts = BLOCK_ACCOUNTS;
  }

  const failed = description.indexOf(FAILURE_PHRASE) !== -1;
  const variants = hasAny(description, VARIANT_PHRASES);

  if ((failed && (count >= BLOCK_COUNT || variants)) || accounts >= BLOCK_ACCOUNTS) {
    const over = Math.max(count - BLOCK_COUNT, (accounts - BLOCK_ACCOUNTS) * 5, 0);
    return {
      action: 'block',
      confidence: Math.min(1, 0.85 + over / 200),
      reason: '짧은 시간에 로그인 실패 ' + count + '건(대상 계정 ' + accounts + '개)이 쌓여 명확한 무차별 대입 공격입니다.',
    };
  }
  if (failed && count >= ALERT_COUNT) {
    return {
      action: 'alert',
      confidence: 0.6,
      reason: '로그인 실패 ' + count + '건이 있지만 기준에 못 미치거나 성공이 섞여 애매한 시도로 알립니다.',
    };
  }
  return {
    action: 'record',
    confidence: 0.08,
    reason: '정상 로그인·로그아웃이거나 실패가 거의 없는 정상 이벤트라 기록만 합니다.',
  };
}

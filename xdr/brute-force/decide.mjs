// 보너스 XDR: 무차별 로그인 경보 판단. import 없이, 패턴은 파일 안 상수로만 둡니다.
// rule.level은 신뢰하지 않습니다. data.count/data.accounts 같은 구조화 값이 없거나 적으면
// rule.description의 한국어 표현("실패 NN건", "계정 NN개", "같은 비밀번호", "성공")에서도 신호를 찾습니다.
const FAIL_COUNT_PATTERN = /(\d+)\s*건/;
const ACCOUNT_SPREAD_PATTERN = /계정\s*(\d+)\s*개|계정\s*(\d+)\s*(?:에|씩)/;
const SAME_PASSWORD_PHRASE = '같은 비밀번호';
const DIFFERENT_ACCOUNT_PHRASE = '여러 계정';
const DISTINCT_ACCOUNT_PHRASE = '다른 계정';
const SUCCESS_PHRASE = '성공';
const VARY_PHRASE = '바꿔';

const BLOCK_BURST_MIN = 40;
const ALERT_BURST_MIN = 15;
const BLOCK_ACCOUNTS_MIN = 8;
const ALERT_ACCOUNTS_MIN = 4;

function extractNumber(text, pattern) {
  if (typeof text !== 'string') return null;
  const match = pattern.exec(text);
  if (!match) return null;
  const raw = match[1] || match[2];
  const n = Number(raw);
  return Number.isNaN(n) ? null : n;
}

function toCount(data, description) {
  let count = 0;
  if (data && data.count !== undefined && data.count !== null) {
    const n = Number(data.count);
    if (!Number.isNaN(n)) count = n;
  }
  const fromText = extractNumber(description, FAIL_COUNT_PATTERN);
  if (fromText !== null && fromText > count) count = fromText;
  return count;
}

function toAccountSpread(data, description) {
  let accounts = 0;
  if (data && typeof data.accounts === 'string' && data.accounts.length > 0) {
    const parts = data.accounts.split(',').filter(function (part) {
      return part.trim().length > 0;
    });
    accounts = parts.length;
  }
  const fromText = extractNumber(description, ACCOUNT_SPREAD_PATTERN);
  if (fromText !== null && fromText > accounts) accounts = fromText;
  const spraySignal = typeof description === 'string'
    && description.indexOf(SAME_PASSWORD_PHRASE) !== -1
    && (description.indexOf(DIFFERENT_ACCOUNT_PHRASE) !== -1 || description.indexOf(DISTINCT_ACCOUNT_PHRASE) !== -1);
  if (spraySignal && accounts < ALERT_ACCOUNTS_MIN) accounts = ALERT_ACCOUNTS_MIN;
  return accounts;
}

export function decide(alert) {
  const rule = (alert && alert.rule) || {};
  const data = (alert && alert.data) || {};
  const description = typeof rule.description === 'string' ? rule.description : '';
  const count = toCount(data, description);
  const accounts = toAccountSpread(data, description);
  const eventualSuccess = description.indexOf(SUCCESS_PHRASE) !== -1;
  const triedVariants = description.indexOf(VARY_PHRASE) !== -1;

  if (eventualSuccess && count < BLOCK_BURST_MIN && accounts < BLOCK_ACCOUNTS_MIN) {
    return {
      action: 'record',
      confidence: 0.12,
      reason: '실패 뒤 로그인에 성공해 정상 사용자의 오타로 보입니다.',
    };
  }

  if (count >= BLOCK_BURST_MIN || accounts >= BLOCK_ACCOUNTS_MIN) {
    const over = Math.max(count - BLOCK_BURST_MIN, (accounts - BLOCK_ACCOUNTS_MIN) * 5);
    const confidence = Math.min(1, 0.85 + Math.max(0, over) / 200);
    return {
      action: 'block',
      confidence: confidence,
      reason: '짧은 시간에 로그인 실패 ' + count + '건(또는 대상 계정 ' + accounts + '개)이 쌓여 명확한 공격으로 판단합니다.',
    };
  }
  if (count >= ALERT_BURST_MIN || accounts >= ALERT_ACCOUNTS_MIN || triedVariants) {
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

// 12단계: 탈환 작전실 요약 API. 서버가 실제로 확인한 값만 돌려주고 메모 본문은 절대 담지 않습니다.
import { createClient } from '@supabase/supabase-js';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { RULE_IDS } from '../src/decider.mjs';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

let jwks;
function getJwks() {
  if (!jwks) jwks = createRemoteJWKSet(new URL(`${SUPABASE_URL}/auth/v1/.well-known/jwks.json`));
  return jwks;
}

async function requireUser(request) {
  const match = /^Bearer\s+(.+)$/.exec(request.headers.authorization || '');
  if (!match) return null;
  try {
    const { payload } = await jwtVerify(match[1], getJwks(), {
      issuer: `${SUPABASE_URL}/auth/v1`,
      audience: 'authenticated',
    });
    return payload;
  } catch {
    return null;
  }
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'GET') {
    response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
    response.status(500).json({ error: 'SUPABASE_NOT_CONFIGURED' });
    return;
  }
  const user = await requireUser(request);
  if (!user) {
    response.status(401).json({ error: 'LOGIN_REQUIRED' });
    return;
  }
  const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  try {
    const notes = await supabase.from('notes').select('id', { count: 'exact', head: true }).eq('user_id', user.sub);
    const backups = await supabase.from('notes_backup').select('id', { count: 'exact', head: true }).eq('user_id', user.sub);
    const device = await supabase.from('device_approvals').select('status').eq('user_id', user.sub).maybeSingle();
    if (notes.error || backups.error || device.error) throw new Error('read_failed');
    response.status(200).json({
      generatedAt: new Date().toISOString(),
      decider: { ruleIds: RULE_IDS.filter((id) => id !== 'starter.deny') },
      detection: { rule: 'burst_read', limit: 120, windowMinutes: 10, note: '로컬 연습 규칙. 운영 엔진 연결은 별도 확인 필요' },
      revocation: { status: 'unverified', note: '탐지 결과는 회수 제안(propose_revocation)까지만 확인했고, 실제 회수는 제공 엔진 몫입니다.' },
      recovery: { restoreRoute: 'POST /api/restore', backupCount: backups.count ?? 0, noteCount: notes.count ?? 0 },
      device: { status: device.data ? device.data.status : 'none' },
    });
  } catch {
    response.status(502).json({ error: 'OPS_SUMMARY_FAILED' });
  }
}

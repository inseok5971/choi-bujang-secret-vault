// 11단계: 기기 승인 상태. 승인 여부는 서버(device_approvals 표)가 정합니다.
// 브라우저의 승인 요청 버튼은 '요청'만 남기며, 'approved'는 운영자가 서버에서만 바꿀 수 있습니다.
import { createClient } from '@supabase/supabase-js';
import { createRemoteJWKSet, jwtVerify } from 'jose';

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
    if (request.method === 'GET') {
      const { data, error } = await supabase
        .from('device_approvals')
        .select('status, requested_at, approved_at')
        .eq('user_id', user.sub)
        .maybeSingle();
      if (error) throw error;
      response.status(200).json({ status: data ? data.status : 'none', requestedAt: data?.requested_at ?? null });
      return;
    }
    if (request.method === 'POST') {
      // 이미 있는 행은 건드리지 않습니다. 새 요청은 항상 pending으로만 들어갑니다.
      const { error } = await supabase
        .from('device_approvals')
        .upsert({ user_id: user.sub, status: 'pending' }, { onConflict: 'user_id', ignoreDuplicates: true });
      if (error) throw error;
      const { data, error: readError } = await supabase
        .from('device_approvals')
        .select('status')
        .eq('user_id', user.sub)
        .single();
      if (readError) throw readError;
      response.status(202).json({ status: data.status });
      return;
    }
    response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  } catch {
    response.status(502).json({ error: 'DEVICE_OPERATION_FAILED' });
  }
}

// 3단계: 서버가 Supabase Auth 로그인 토큰을 직접 검증합니다.
// 아직 "내 자료만" 필터링은 하지 않습니다 (4단계에서 처리). 로그인한 사람이면 누구나 메모를 보고 쓸 수 있습니다.
import { createClient } from '@supabase/supabase-js';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

let jwks;
function getJwks() {
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`${SUPABASE_URL}/auth/v1/.well-known/jwks.json`));
  }
  return jwks;
}

async function requireUser(request) {
  const auth = request.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/.exec(auth);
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
    response.status(401).json({ error: 'LOGIN_REQUIRED', message: '로그인이 필요합니다.' });
    return;
  }
  const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  try {
    if (request.method === 'GET') {
      const { data, error } = await supabase
        .from('notes')
        .select('id, title, content')
        .order('id', { ascending: true });
      if (error) throw error;
      response.status(200).json({ sampleMarker: 'SAMPLE_NOTE_1', notes: data ?? [] });
      return;
    }
    if (request.method === 'POST') {
      const body = typeof request.body === 'string' ? JSON.parse(request.body || '{}') : (request.body || {});
      const title = String(body.title || '').slice(0, 200);
      const content = String(body.content || '').slice(0, 2000);
      if (!title || !content) {
        response.status(400).json({ error: 'INVALID_BODY' });
        return;
      }
      const { data, error } = await supabase
        .from('notes')
        .insert({ title, content, user_id: user.sub })
        .select('id, title, content')
        .single();
      if (error) throw error;
      response.status(201).json({ note: data });
      return;
    }
    if (request.method === 'PATCH' || request.method === 'PUT') {
      const id = Number(request.query?.id);
      const body = typeof request.body === 'string' ? JSON.parse(request.body || '{}') : (request.body || {});
      if (!Number.isInteger(id)) {
        response.status(400).json({ error: 'INVALID_ID' });
        return;
      }
      const patch = {};
      if (typeof body.title === 'string') patch.title = body.title.slice(0, 200);
      if (typeof body.content === 'string') patch.content = body.content.slice(0, 2000);
      const { data, error } = await supabase
        .from('notes')
        .update(patch)
        .eq('id', id)
        .select('id, title, content')
        .single();
      if (error) throw error;
      response.status(200).json({ note: data });
      return;
    }
    if (request.method === 'DELETE') {
      const id = Number(request.query?.id);
      if (!Number.isInteger(id)) {
        response.status(400).json({ error: 'INVALID_ID' });
        return;
      }
      const { error } = await supabase.from('notes').delete().eq('id', id);
      if (error) throw error;
      response.status(204).end();
      return;
    }
    response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  } catch (error) {
    response.status(502).json({ error: 'NOTES_OPERATION_FAILED' });
  }
}

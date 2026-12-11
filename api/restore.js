// 10단계: 침해 전에 만들어 둔 비공개 사본(notes_backup)에서 메모 한 건만 복원합니다.
// 로그인한 사용자 본인의 메모만, 사본의 ID·소유자·내용 해시를 대조한 뒤 복원합니다.
import { createHash } from 'node:crypto';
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

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') {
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
  let body = {};
  try {
    body = typeof request.body === 'string' ? JSON.parse(request.body || '{}') : (request.body || {});
  } catch {
    response.status(400).json({ error: 'INVALID_BODY' });
    return;
  }
  const id = Number(body.id ?? body.noteId ?? body.note_id ?? request.query?.id ?? request.query?.noteId);
  if (!Number.isInteger(id) || id <= 0) {
    response.status(400).json({ error: 'INVALID_ID' });
    return;
  }
  const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  try {
    const { data: backup, error } = await supabase
      .from('notes_backup')
      .select('id, user_id, title, content, content_sha256')
      .eq('id', id)
      .eq('user_id', user.sub)
      .maybeSingle();
    if (error) throw error;
    if (!backup) {
      response.status(404).json({ error: 'BACKUP_NOT_FOUND' });
      return;
    }
    if (sha256(`${backup.title}\n${backup.content}`) !== backup.content_sha256) {
      response.status(409).json({ error: 'BACKUP_HASH_MISMATCH' });
      return;
    }
    const { data: current, error: currentError } = await supabase
      .from('notes')
      .select('id, user_id')
      .eq('id', id)
      .maybeSingle();
    if (currentError) throw currentError;
    if (current && current.user_id !== user.sub) {
      response.status(403).json({ error: 'NOT_OWNER' });
      return;
    }
    const { data, error: writeError } = await supabase
      .from('notes')
      .upsert({ id: backup.id, user_id: backup.user_id, title: backup.title, content: backup.content }, { onConflict: 'id' })
      .select('id, title, content')
      .single();
    if (writeError) throw writeError;
    response.status(200).json({ restored: data, contentSha256: backup.content_sha256 });
  } catch {
    response.status(502).json({ error: 'RESTORE_FAILED' });
  }
}

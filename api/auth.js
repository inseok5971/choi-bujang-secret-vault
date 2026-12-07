// 5단계: 로그인 요청도 서버를 거치게 해, 브라우저에 Supabase 공개 키를 두지 않습니다.
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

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
  const action = String(request.query?.action || '');
  const path = action === 'signup' ? '/signup' : action === 'signin' ? '/token?grant_type=password' : null;
  if (!path) {
    response.status(400).json({ error: 'INVALID_ACTION' });
    return;
  }
  const body = typeof request.body === 'string' ? JSON.parse(request.body || '{}') : (request.body || {});
  const email = String(body.email || '').slice(0, 200);
  const password = String(body.password || '');
  if (!email || password.length < 6) {
    response.status(400).json({ error: 'INVALID_CREDENTIALS' });
    return;
  }
  try {
    const upstream = await fetch(`${SUPABASE_URL}/auth/v1${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_SECRET_KEY },
      body: JSON.stringify({ email, password }),
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      response.status(upstream.status).json({ error: data.error_description || data.msg || data.error || 'AUTH_FAILED' });
      return;
    }
    response.status(200).json({
      access_token: data.access_token ?? null,
      refresh_token: data.refresh_token ?? null,
      user: data.user ? { email: data.user.email } : null,
    });
  } catch {
    response.status(502).json({ error: 'AUTH_UPSTREAM_FAILED' });
  }
}

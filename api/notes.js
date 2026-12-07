// 2단계: 가상 메모를 코드 밖(Supabase DB)으로 옮기고, 서버 API로만 제공합니다.
// 3단계 전까지는 로그인 검사 없이 누구나 호출할 수 있는 상태입니다. (다음 단계에서 막을 대상)
import { createClient } from '@supabase/supabase-js';

export default async function handler(_request, response) {
  response.setHeader('Cache-Control', 'no-store');
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    response.status(500).json({ error: 'SUPABASE_NOT_CONFIGURED' });
    return;
  }
  try {
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await supabase
      .from('notes')
      .select('title, content')
      .order('id', { ascending: true });
    if (error) throw error;
    response.status(200).json({ sampleMarker: 'SAMPLE_NOTE_1', notes: data ?? [] });
  } catch (error) {
    response.status(502).json({ error: 'NOTES_FETCH_FAILED' });
  }
}

/**
 * Supabase 클라이언트 싱글톤.
 *
 * - URL / anon key 는 .env.local 에서만 읽습니다. (코드에 하드코딩 금지)
 * - anon key 는 브라우저 노출을 전제로 한 공개 키이며, 실제 접근 제어는 DB 의 RLS 가 담당합니다.
 * - service_role 키는 RLS 를 우회하므로 절대 프론트엔드에 넣지 마세요.
 */
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** env 가 비어 있으면 앱이 흰 화면 대신 설정 안내 화면을 보여주도록 플래그로 노출 */
export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null;

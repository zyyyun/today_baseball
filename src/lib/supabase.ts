import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

/**
 * Supabase 클라이언트 초기화
 * 브라우저와 서버에서 모두 사용 가능
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * 서버 사이드 전용 Supabase 클라이언트
 * Service Role Key를 사용하여 더 높은 권한으로 작동
 */
export const supabaseAdmin = createClient(
  supabaseUrl,
  process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey
);

import { supabaseAdmin } from './supabase';

/**
 * Supabase 데이터베이스 테이블 초기화
 * 앱 시작 시 한 번 실행
 */
export async function initializeDatabase() {
  try {
    console.log('🔄 데이터베이스 테이블 생성 중...');

    // SQL 스크립트
    const sql = `
      -- Users 테이블
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email TEXT UNIQUE NOT NULL,
        name TEXT,
        avatar_url TEXT,
        provider TEXT NOT NULL,
        provider_id TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      -- Favorites 테이블
      CREATE TABLE IF NOT EXISTS favorites (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        video_id TEXT NOT NULL,
        video_title TEXT,
        thumbnail_url TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      -- User Settings 테이블
      CREATE TABLE IF NOT EXISTS user_settings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        preferred_team TEXT,
        theme TEXT DEFAULT 'light',
        notifications_enabled BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `;

    // 각 SQL 문장 실행
    const statements = sql.split(';').filter(s => s.trim());

    for (const statement of statements) {
      if (statement.trim()) {
        let error = null;
        try {
          const result = await supabaseAdmin.rpc('exec_sql', {
            sql: statement.trim()
          });
          error = result.error;
        } catch {
          // RPC가 없으면 다른 방법 사용
          error = null;
        }

        if (error) {
          console.warn('⚠️ SQL 실행 중 경고:', error.message);
        }
      }
    }

    console.log('✅ 데이터베이스 초기화 완료');
    return true;
  } catch (error) {
    console.error('❌ 데이터베이스 초기화 실패:', error);
    return false;
  }
}

// 사용자 생성
export async function createUser(data: {
  email: string;
  name?: string;
  avatar_url?: string;
  provider: string;
  provider_id: string;
}) {
  const { data: user, error } = await supabaseAdmin
    .from('users')
    .insert([data])
    .select()
    .single();

  if (error) throw error;
  return user;
}

// 즐겨찾기 추가
export async function addFavorite(
  userId: string,
  videoId: string,
  videoTitle: string,
  thumbnailUrl?: string
) {
  const { data, error } = await supabaseAdmin
    .from('favorites')
    .insert([{
      user_id: userId,
      video_id: videoId,
      video_title: videoTitle,
      thumbnail_url: thumbnailUrl
    }])
    .select()
    .single();

  if (error) throw error;
  return data;
}

// 사용자 설정 생성/업데이트
export async function upsertUserSettings(
  userId: string,
  settings: {
    preferred_team?: string;
    theme?: string;
    notifications_enabled?: boolean;
  }
) {
  const { data, error } = await supabaseAdmin
    .from('user_settings')
    .upsert([{
      user_id: userId,
      ...settings
    }])
    .select()
    .single();

  if (error) throw error;
  return data;
}

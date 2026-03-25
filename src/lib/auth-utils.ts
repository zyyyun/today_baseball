import type { User } from '@/types';

/**
 * Generate a cryptographically secure random state parameter for OAuth CSRF protection.
 * Uses Web Crypto API (available in both browsers and Node.js v16+).
 */
export function generateState(): string {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Decode a base64-encoded user object from a URL parameter.
 * Returns null if the string is invalid or missing required fields.
 * Note: No longer used since tokens are stored in httpOnly cookies.
 * Kept for backward compatibility.
 */
export function parseUserFromUrl(encodedUser: string): User | null {
  try {
    // Support both browser (atob) and server (Buffer) environments
    let json: string;
    if (typeof Buffer !== 'undefined') {
      json = Buffer.from(encodedUser, 'base64').toString('utf-8');
    } else {
      json = decodeURIComponent(escape(atob(encodedUser)));
    }
    const user = JSON.parse(json);
    // Basic validation: ensure required fields exist
    if (!user.id || !user.provider) {
      return null;
    }
    return user as User;
  } catch (error) {
    console.error('Failed to parse user from URL:', error);
    return null;
  }
}

/**
 * Remove all auth-related keys from localStorage.
 * Safe to call even when localStorage is unavailable.
 */
export function clearAuthStorage(): void {
  try {
    localStorage.removeItem('auth_user');
    localStorage.removeItem('auth_loading');
  } catch (error) {
    console.error('Failed to clear auth storage:', error);
  }
}

/**
 * Check if an OAuth token has expired.
 * Returns false if no expiry is set (token assumed valid).
 */
export function isTokenExpired(tokenExpiry?: number): boolean {
  if (!tokenExpiry) return false;
  return Date.now() > tokenExpiry;
}

// ==========================================
// OAuth Provider User Profile Interfaces
// ==========================================

/**
 * Kakao OAuth user profile response format
 * Reference: https://developers.kakao.com/docs/latest/ko/kakaologin/common
 */
export interface KakaoUserInfo {
  id: number;
  kakao_account: {
    profile: {
      nickname: string;
      profile_image_url?: string;
      thumbnail_image_url?: string;
    };
    email?: string;
  };
}

/**
 * Naver OAuth user profile response format
 * Reference: https://developers.naver.com/docs/login/api
 */
export interface NaverUserInfo {
  resultcode: string;
  message: string;
  response: {
    id: string;
    nickname?: string;
    name?: string;
    email?: string;
    profile_image?: string;
    birthday?: string;
    birthyear?: string;
    gender?: string;
  };
}

/**
 * Google OAuth user profile response format
 * Reference: https://developers.google.com/identity/protocols/oauth2/openid-connect
 */
export interface GoogleUserInfo {
  id: string;
  email: string;
  name?: string;
  picture?: string;
  verified_email?: boolean;
}

// ==========================================
// User Profile Normalization
// ==========================================

/**
 * Normalized user profile (unified across all OAuth providers)
 */
export interface NormalizedUserProfile {
  id: string;
  email: string;
  name: string;
  picture: string;
}

/**
 * Normalize user profile data from any OAuth provider to a unified format.
 *
 * Handles provider-specific differences:
 * - Kakao: id is numeric, must convert to string; email may be absent
 * - Naver: response is wrapped in response.* structure; email often missing
 * - Google: standard format
 *
 * All missing fields get reasonable defaults to ensure safe rendering.
 */
export function normalizeUserProfile(
  provider: string,
  data: KakaoUserInfo | NaverUserInfo | GoogleUserInfo
): NormalizedUserProfile {
  if (provider.toLowerCase() === 'kakao') {
    const kakaoData = data as KakaoUserInfo;
    return {
      id: String(kakaoData.id), // Kakao ID is numeric, convert to string
      email: kakaoData.kakao_account?.email || 'no-email@kakao.local',
      name: kakaoData.kakao_account?.profile?.nickname || 'Kakao User',
      picture: kakaoData.kakao_account?.profile?.profile_image_url || '',
    };
  } else if (provider.toLowerCase() === 'naver') {
    const naverData = data as NaverUserInfo;
    return {
      id: naverData.response?.id || '',
      email: naverData.response?.email || 'no-email@naver.local',
      name: naverData.response?.name || naverData.response?.nickname || 'Naver User',
      picture: naverData.response?.profile_image || '',
    };
  } else {
    // Google (or any other provider using standard format)
    const googleData = data as GoogleUserInfo;
    return {
      id: googleData.id || '',
      email: googleData.email || 'no-email@google.local',
      name: googleData.name || 'Google User',
      picture: googleData.picture || '',
    };
  }
}

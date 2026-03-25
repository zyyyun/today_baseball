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

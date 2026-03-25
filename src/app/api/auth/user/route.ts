import { NextRequest, NextResponse } from 'next/server';
import type { User } from '@/types/index';

export async function GET(request: NextRequest) {
  try {
    // 1. Check if access_token exists (primary auth check)
    const accessToken = request.cookies.get('access_token')?.value;
    if (!accessToken) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // 2. Try to get user info from user_data cookie (fast path)
    const userDataCookie = request.cookies.get('user_data')?.value;
    const activeProvider = request.cookies.get('active_provider')?.value || 'google';

    if (userDataCookie) {
      try {
        const userData = JSON.parse(userDataCookie);

        // Check if token expired based on tokenExpiry
        if (userData.tokenExpiry && Date.now() > userData.tokenExpiry) {
          // Token expired but access_token still exists - let it continue
          // This will be caught on next token refresh
          console.warn('User token expired, but session maintained by access_token');
        }

        // Build user object with activeProvider
        const user: User = {
          ...userData,
          activeProvider: activeProvider as 'google' | 'kakao' | 'naver',
        };

        return NextResponse.json(user);
      } catch (parseError) {
        console.warn('Failed to parse user_data cookie, using fallback:', parseError);
        // Fall through to fallback response
      }
    }

    // 3. Fallback: access_token exists but user_data is missing/expired
    // Return minimal user object - client will have cached info
    // This prevents 401 errors when user_data cookie TTL expires
    const fallbackUser: Partial<User> = {
      id: 'unknown',
      email: 'unknown',
      name: 'User',
      activeProvider: activeProvider as 'google' | 'kakao' | 'naver',
    };

    return NextResponse.json(fallbackUser);
  } catch (error) {
    console.error('Session validation error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

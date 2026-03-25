import { NextRequest, NextResponse } from 'next/server';
import type { User } from '@/types/index';

export async function GET(request: NextRequest) {
  try {
    // 1. Read httpOnly cookies
    const accessToken = request.cookies.get('access_token')?.value;
    const userDataCookie = request.cookies.get('user_data')?.value;
    const activeProvider = request.cookies.get('active_provider')?.value || 'google';

    if (!accessToken) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // 2. If user_data cookie exists, parse and return it
    if (userDataCookie) {
      try {
        const userData = JSON.parse(userDataCookie);

        // Check if token expired
        if (userData.tokenExpiry && Date.now() > userData.tokenExpiry) {
          return NextResponse.json({ error: 'Token expired' }, { status: 401 });
        }

        // 3. Build user object with activeProvider
        const user: User = {
          ...userData,
          activeProvider: activeProvider as 'google' | 'kakao' | 'naver',
          // linkedProviders: tracked in User.linkedProviders field (set during OAuth callback)
          // v1.0: Each provider login updates activeProvider
          // v1.1: Will support full linkedProviders from cloud DB
        };

        return NextResponse.json(user);
      } catch (parseError) {
        console.warn('Failed to parse user_data cookie:', parseError);
        return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
      }
    }

    // If no user_data cookie, token exists but user info is missing
    return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
  } catch (error) {
    console.error('Session validation error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

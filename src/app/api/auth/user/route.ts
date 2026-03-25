import { NextRequest, NextResponse } from 'next/server';

interface UserData {
  id: string;
  email: string | null;
  name: string | null;
  picture: string | null;
  provider: 'google' | 'kakao' | 'naver';
  tokenExpiry?: number;
}

export async function GET(request: NextRequest) {
  try {
    // Read httpOnly cookie (server-side only)
    const accessToken = request.cookies.get('access_token')?.value;
    const userDataCookie = request.cookies.get('user_data')?.value;

    if (!accessToken) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // If user_data cookie exists, parse and return it
    if (userDataCookie) {
      try {
        const user = JSON.parse(userDataCookie) as UserData;

        // Check if token expired
        if (user.tokenExpiry && Date.now() > user.tokenExpiry) {
          return NextResponse.json({ error: 'Token expired' }, { status: 401 });
        }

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

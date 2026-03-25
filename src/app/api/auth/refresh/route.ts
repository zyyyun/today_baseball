import { NextRequest, NextResponse } from 'next/server';
import { getOAuthConfig } from '@/lib/oauth-config';

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
}

export async function POST(request: NextRequest) {
  try {
    const refreshToken = request.cookies.get('refresh_token')?.value;

    if (!refreshToken) {
      return NextResponse.json({ error: 'No refresh token' }, { status: 401 });
    }

    // Determine provider from user_data cookie or default to 'google'
    const userDataCookie = request.cookies.get('user_data')?.value;
    let provider = 'google';

    if (userDataCookie) {
      try {
        const userData = JSON.parse(userDataCookie);
        provider = userData.provider || 'google';
      } catch {
        // Fall back to default provider
      }
    }

    const config = getOAuthConfig(provider);

    // Exchange refresh token for new access token
    const tokenResponse = await fetch(config.token, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: config.clientId,
        client_secret: config.clientSecret,
      }).toString(),
    });

    if (!tokenResponse.ok) {
      // Refresh failed; clear cookies and return 401
      const response = NextResponse.json({ error: 'Token refresh failed' }, { status: 401 });
      response.cookies.delete('access_token');
      response.cookies.delete('refresh_token');
      response.cookies.delete('user_data');
      return response;
    }

    const tokens = await tokenResponse.json() as TokenResponse;

    // Update httpOnly access token
    const response = NextResponse.json({ success: true });
    response.cookies.set('access_token', tokens.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: tokens.expires_in || 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    console.error('Token refresh error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

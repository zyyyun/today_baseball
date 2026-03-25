import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({ success: true });

  // Clear all auth cookies
  response.cookies.delete('access_token');
  response.cookies.delete('refresh_token');
  response.cookies.delete('user_data');
  response.cookies.delete('oauth_state', {
    path: '/',
    sameSite: 'lax',
  });
  response.cookies.delete('active_provider', {
    path: '/',
    sameSite: 'lax',
  });

  return response;
}

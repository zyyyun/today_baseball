import { NextRequest, NextResponse } from 'next/server';
import type { User } from '@/types/index';
import { getOAuthConfig } from '@/lib/oauth-config';
import {
  normalizeUserProfile,
  type KakaoUserInfo,
  type NaverUserInfo,
  type GoogleUserInfo,
} from '@/lib/auth-utils';

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  id_token?: string;
  scope?: string;
  token_type?: string;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params;
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const redirectPath = searchParams.get('redirect') || '/mypage';

  try {
    // Validate authorization code presence
    if (!code) {
      console.error('OAuth callback: missing authorization code');
      return NextResponse.redirect(
        new URL('/?error=auth_failed&reason=no_code', request.url)
      );
    }

    // Validate state parameter (CSRF protection)
    const storedState = request.cookies.get('oauth_state')?.value;
    if (!state || !storedState || state !== storedState) {
      console.error('OAuth callback: state mismatch (CSRF attempt detected)', {
        received: state?.substring(0, 10),
        stored: storedState?.substring(0, 10),
      });
      return NextResponse.redirect(
        new URL('/?error=auth_failed&reason=invalid_state', request.url)
      );
    }

    // Get provider configuration
    const config = getOAuthConfig(provider);

    // Exchange authorization code for access token
    const tokenResponse = await exchangeCodeForToken(
      config.token,
      {
        grant_type: 'authorization_code',
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
      }
    );

    // Fetch user profile from provider
    const userProfile = await fetchUserProfile(
      provider,
      config.userinfo,
      tokenResponse.access_token
    );

    // Normalize user profile across providers (handles Kakao/Naver/Google differences)
    const normalizedProfile = normalizeUserProfile(provider, userProfile);

    // Create user session object
    const user: User = {
      id: normalizedProfile.id,
      email: normalizedProfile.email,
      name: normalizedProfile.name,
      picture: normalizedProfile.picture,
      provider: provider as 'google' | 'kakao' | 'naver',
      activeProvider: provider as 'google' | 'kakao' | 'naver',
      tokenExpiry: tokenResponse.expires_in
        ? Date.now() + tokenResponse.expires_in * 1000
        : undefined,
    };

    // Create redirect response
    const redirectUrl = new URL(redirectPath, request.url);
    const response = NextResponse.redirect(redirectUrl);

    // Set httpOnly access token cookie (24 hours)
    const accessTokenMaxAge = tokenResponse.expires_in || 24 * 60 * 60;
    response.cookies.set('access_token', tokenResponse.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: accessTokenMaxAge,
    });

    // Set httpOnly refresh token cookie (30 days) if provided
    if (tokenResponse.refresh_token) {
      response.cookies.set('refresh_token', tokenResponse.refresh_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 30 * 24 * 60 * 60,
      });
    }

    // Store user data in temporary cookie for hydration (not httpOnly, expires in 5 minutes)
    // TTL extended from 60s to 300s to allow time for initial page load and hydration
    // After 5 minutes, /api/auth/user endpoint will use access_token for validation
    response.cookies.set('user_data', JSON.stringify({
      id: user.id,
      email: user.email,
      name: user.name,
      picture: user.picture,
      provider: user.provider,
      activeProvider: user.activeProvider,
      tokenExpiry: user.tokenExpiry,
    }), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 300, // 5 minutes for hydration only (extended from 60s)
    });

    // Store active provider for client-side tracking (not httpOnly for AuthContext access)
    response.cookies.set('active_provider', provider, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 24 * 60 * 60, // 24 hours
    });

    // Clear OAuth state cookie
    response.cookies.delete('oauth_state');

    return response;
  } catch (error) {
    console.error('OAuth callback error:', {
      provider,
      error: error instanceof Error ? error.message : 'Unknown error',
    });

    // Determine user-friendly error message
    let errorReason = 'auth_failed';
    if (error instanceof Error) {
      if (error.message.includes('network')) {
        errorReason = 'network_error';
      } else if (error.message.includes('Invalid redirect')) {
        errorReason = 'config_error';
      }
    }

    return NextResponse.redirect(
      new URL(`/?error=${errorReason}&provider=${provider}`, request.url)
    );
  }
}

/**
 * Exchange authorization code for access token with OAuth provider
 */
async function exchangeCodeForToken(
  tokenEndpoint: string,
  params: Record<string, string>
): Promise<TokenResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000); // 10 second timeout

  try {
    const response = await fetch(tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(params).toString(),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Token exchange failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data as TokenResponse;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetch user profile from OAuth provider.
 * Supports Google, Kakao, and Naver formats.
 */
async function fetchUserProfile(
  provider: string,
  userinfoEndpoint: string,
  accessToken: string
): Promise<KakaoUserInfo | NaverUserInfo | GoogleUserInfo> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000); // 10 second timeout

  try {
    const response = await fetch(userinfoEndpoint, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`User profile fetch failed: ${response.status}`);
    }

    const data = await response.json();

    // Validate based on provider format
    if (provider.toLowerCase() === 'naver') {
      // Naver wraps response in response.* structure
      if (!data.response?.id) {
        throw new Error('Provider response missing required user ID');
      }
    } else if (!data.id) {
      // Google and Kakao have id at root level
      throw new Error('Provider response missing required user ID');
    }

    return data as KakaoUserInfo | NaverUserInfo | GoogleUserInfo;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`network timeout fetching user profile from ${provider}`);
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

import { NextRequest, NextResponse } from 'next/server';
import type { User } from '@/types/index';
import { getOAuthConfig } from '@/lib/oauth-config';

interface TokenResponse {
  access_token: string;
  expires_in?: number;
  id_token?: string;
  scope?: string;
  token_type?: string;
}

interface GoogleUserInfo {
  id: string;
  email: string;
  name?: string;
  picture?: string;
  verified_email?: boolean;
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

    // Create user session object
    const user: User = {
      id: userProfile.id,
      email: userProfile.email,
      name: userProfile.name || null,
      image: userProfile.picture || null,
      provider: provider as 'google' | 'kakao' | 'naver',
      accessToken: tokenResponse.access_token,
      tokenExpiry: tokenResponse.expires_in
        ? Date.now() + tokenResponse.expires_in * 1000
        : undefined,
    };

    // Encode user for redirect (frontend will decode with parseUserFromUrl)
    const userData = Buffer.from(JSON.stringify(user)).toString('base64');
    const redirectUrl = new URL(redirectPath, request.url);
    redirectUrl.searchParams.set('user', userData);

    // Create response with redirect
    const response = NextResponse.redirect(redirectUrl);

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
 * Fetch user profile from OAuth provider
 */
async function fetchUserProfile(
  provider: string,
  userinfoEndpoint: string,
  accessToken: string
): Promise<GoogleUserInfo> {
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

    // Basic validation: ensure we got at least an ID
    if (!data.id) {
      throw new Error('Provider response missing required user ID');
    }

    return data as GoogleUserInfo;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`network timeout fetching user profile from ${provider}`);
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

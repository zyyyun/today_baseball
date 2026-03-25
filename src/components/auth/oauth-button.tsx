'use client';

import { useState } from 'react';
import { generateState } from '@/lib/auth-utils';

interface OAuthButtonProps {
  provider: 'google' | 'kakao' | 'naver';
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
}

export default function OAuthButton({ provider, disabled = false, onClick, className = '' }: OAuthButtonProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    onClick?.();
    try {
      setIsLoading(true);

      // Generate cryptographically random state for CSRF protection
      const state = generateState();
      const nonce = generateState(); // Additional security for OpenID Connect

      // Store state in sessionStorage for client-side reference
      sessionStorage.setItem(`oauth_state_${provider}`, state);
      sessionStorage.setItem(`oauth_nonce_${provider}`, nonce);

      // Set cookie for backend validation (Plan 02 reads this)
      document.cookie = `oauth_state=${state}; path=/; SameSite=Lax`;

      // Build authorization URL using NEXT_PUBLIC env vars (client-accessible)
      const authUrl = buildClientAuthorizationUrl(provider, state, nonce);

      // Redirect to provider
      window.location.href = authUrl;
    } catch (error) {
      console.error('Login error:', error);
      setIsLoading(false);
    }
  };

  // Provider-specific button labels and colors
  const labels: Record<string, string> = {
    google: 'Google로 로그인',
    kakao: 'Kakao로 로그인',
    naver: 'Naver로 로그인',
  };

  const colors: Record<string, { bg: string; text: string; hover: string }> = {
    google: {
      bg: 'bg-white',
      text: 'text-gray-900',
      hover: 'hover:bg-gray-100',
    },
    kakao: {
      bg: 'bg-yellow-400',
      text: 'text-gray-900',
      hover: 'hover:bg-yellow-500',
    },
    naver: {
      bg: 'bg-green-600',
      text: 'text-white',
      hover: 'hover:bg-green-700',
    },
  };

  const color = colors[provider];

  return (
    <button
      onClick={handleLogin}
      disabled={isLoading || disabled}
      className={`
        w-full px-6 py-3 rounded-lg font-semibold text-lg
        transition-colors duration-200
        ${color.bg} ${color.text} ${color.hover}
        disabled:opacity-50 disabled:cursor-not-allowed
        border border-gray-300
        sm:py-2 sm:text-base
        ${className}
      `}
    >
      {isLoading ? '로그인 중...' : labels[provider]}
    </button>
  );
}

/**
 * Build OAuth authorization URL on the client using NEXT_PUBLIC env vars.
 * This avoids calling server-side getOAuthConfig which requires non-public env vars.
 */
function buildClientAuthorizationUrl(
  provider: 'google' | 'kakao' | 'naver',
  state: string,
  nonce: string
): string {
  const baseUrl =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const redirectUri = `${baseUrl}/api/auth/${provider}/callback`;

  const providerConfigs: Record<
    'google' | 'kakao' | 'naver',
    { authorization: string; clientId: string; scopes: string[] }
  > = {
    google: {
      authorization: 'https://accounts.google.com/o/oauth2/v2/auth',
      clientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '',
      scopes: ['openid', 'email', 'profile'],
    },
    kakao: {
      authorization: 'https://kauth.kakao.com/oauth/authorize',
      clientId: process.env.NEXT_PUBLIC_KAKAO_CLIENT_ID ?? '',
      scopes: ['profile_nickname', 'profile_image', 'account_email'],
    },
    naver: {
      authorization: 'https://nid.naver.com/oauth2.0/authorize',
      clientId: process.env.NEXT_PUBLIC_NAVER_CLIENT_ID ?? '',
      scopes: ['name', 'email', 'profile_image'],
    },
  };

  const config = providerConfigs[provider];

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: config.scopes.join(' '),
    state,
    nonce,
  });

  return `${config.authorization}?${params.toString()}`;
}

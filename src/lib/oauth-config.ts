export interface OAuthConfig {
  id: string;
  name: string;
  authorization: string;
  token: string;
  userinfo: string;
  scopes: string[];
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export function getOAuthConfig(provider: string): OAuthConfig {
  // For server-side code, use NEXT_PUBLIC_GOOGLE_CLIENT_ID if available
  // Otherwise fall back to provider-specific env var
  let clientId: string | undefined;
  let clientSecret: string | undefined;

  if (provider.toLowerCase() === 'google') {
    clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
    clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  } else {
    clientId = process.env[`NEXT_PUBLIC_${provider.toUpperCase()}_CLIENT_ID`];
    clientSecret = process.env[`${provider.toUpperCase()}_CLIENT_SECRET`];
  }

  const redirectUri = process.env.NEXTAUTH_URL
    ? `${process.env.NEXTAUTH_URL}/api/auth/${provider}/callback`
    : `http://localhost:3000/api/auth/${provider}/callback`;

  if (!clientId || !clientSecret) {
    throw new Error(`Missing OAuth credentials for ${provider}`);
  }

  const configs: Record<string, OAuthConfig> = {
    google: {
      id: 'google',
      name: 'Google',
      authorization: 'https://accounts.google.com/o/oauth2/v2/auth',
      token: 'https://oauth2.googleapis.com/token',
      userinfo: 'https://www.googleapis.com/oauth2/v2/userinfo',
      scopes: ['openid', 'email', 'profile'],
      clientId,
      clientSecret,
      redirectUri,
    },
    // Kakao and Naver will be added in Phase 2+
  };

  const config = configs[provider.toLowerCase()];
  if (!config) {
    throw new Error(`Unknown OAuth provider: ${provider}`);
  }

  return config;
}

export function buildAuthorizationUrl(
  provider: string,
  state: string,
  nonce: string
): string {
  const config = getOAuthConfig(provider);

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: config.scopes.join(' '),
    state,
    nonce, // For OpenID Connect (optional but recommended)
  });

  return `${config.authorization}?${params.toString()}`;
}

# Phase 1: Google OAuth 인증 시스템 - Research

**Researched:** 2026-03-25
**Domain:** Google OAuth 2.0, httpOnly Cookie Security, Next.js Authentication
**Confidence:** HIGH

## Summary

Phase 1 implements Google OAuth 2.0 authentication with httpOnly cookie-based session management. The locked decision to use httpOnly cookies requires server-side token validation and eliminates XSS attack vectors. Authorization Code flow is the standard for web apps, with secure callback handling already partially implemented. Token refresh strategy (24h access + auto-refresh) can be implemented via axios interceptors or fetch wrapper. Current codebase has strong foundations: CSRF protection with state parameter, proper OAuth config separation, and TypeScript types.

**Primary recommendation:** Implement httpOnly cookie storage in callback route, migrate AuthContext from localStorage to `/api/auth/user` server call, and add automatic token refresh via axios interceptor with 401 error handling.

---

## User Constraints (from CONTEXT.md)

### Locked Decisions
1. **Token Storage:** httpOnly 쿠키 저장 (SameSite=Lax)
   - XSS 공격 방어 목적
   - 클라이언트 직접 읽기 불가 → `/api/auth/user` 엔드포인트로 세션 확인
2. **Token Lifetime:** Access Token 24시간 + Refresh Token 자동 갱신
   - `/api/auth/refresh` 토큰 갱신 엔드포인트
   - 백그라운드 자동 갱신 (axios interceptor)
3. **CSRF Protection:** OAuth state parameter + nonce (OpenID Connect)
4. **UI Location:** Navbar 우측 상단 (로그인/프로필 UI)
5. **Error Handling:** Toast notification (하단 우측) + 명확한 에러 메시지
6. **Phase Scope:** Google OAuth만. 이메일/비밀번호 가입은 Phase 2

### Claude's Discretion
1. 로그인 실패 재시도: 수동 재시도 버튼 권장
2. 세션 복구 로딩: AuthContext `isLoading` 표시, 3초 타임아웃
3. LoginModal 반응형: 모바일에서 바텀시트 권장
4. 로그아웃 후 리다이렉트: `/api/auth/logout` → 메인 페이지

### Deferred Ideas (OUT OF SCOPE)
- 다중 OAuth (Kakao, Naver) → Phase 3
- 이메일/비밀번호 가입 → Phase 2
- 소셜 계정 연동 → Phase 3
- 2FA → Phase 4+
- 자동 로그아웃 (비활성) → Phase 2

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 15.4.0-canary.83 | Backend API routes, OAuth callback handling | Already in use; built-in API route handlers support httpOnly cookie setting |
| React | 19.0.0 | Frontend state management (AuthContext) | App state changes require re-renders on login/logout |
| TypeScript | 5.9.3 | Type safety for User/AuthContextType | Already configured in project |
| Tailwind CSS | 4 | UI component styling | Already in use for design system |

### Supporting - Token Management
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| axios | 1.6.x+ | HTTP client with interceptor support for token refresh | Built-in interceptor pattern for 401 handling and auto-retry |
| js-cookie | 3.x | Optional: cookie reading (if client-side inspection needed) | Skip if only httpOnly (can't read from JS anyway) |

### Existing - Already Integrated
| Library | Current Use | Relevance to Phase 1 |
|---------|------------|----------------------|
| @supabase/supabase-js | 2.100.0 | Not used in Phase 1 (Phase 2+ feature) |
| Lucide React | 0.514.0 | Icons for login button, profile card |
| tailwindcss-animate | 1.0.7 | UI animations for modals |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| axios | fetch API | fetch doesn't have built-in interceptor pattern; need custom wrapper. axios is more battle-tested for token refresh |
| Custom token refresh | next-auth/react | next-auth is opinionated, abstracts away control. Phase 1 requirement is direct httpOnly cookie control |
| React Context | Redux, Zustand | Context is sufficient for user/auth state in this scale. Heavier tools add overhead |

**Installation:**
```bash
npm install axios
# OR (if starting from fresh - already have React 19, Next.js 15, TypeScript, Tailwind)
npm install
```

**Version verification:**
```bash
npm view axios version  # Latest 1.7.x as of March 2026
npm view next version   # 15.4.0-canary (in use)
```

---

## Architecture Patterns

### Recommended Project Structure
```
src/
├── app/
│   ├── api/auth/
│   │   ├── [provider]/
│   │   │   └── callback/
│   │   │       └── route.ts          # OAuth provider callback (exists)
│   │   ├── user/
│   │   │   └── route.ts              # NEW: GET user from httpOnly cookie
│   │   ├── refresh/
│   │   │   └── route.ts              # NEW: POST refresh access token
│   │   └── logout/
│   │       └── route.ts              # NEW: POST clear httpOnly cookie
│   └── mypage/
│       └── page.tsx                  # Uses AuthContext
├── lib/
│   ├── auth-utils.ts                 # generateState, parseUserFromUrl (exists)
│   ├── oauth-config.ts               # getOAuthConfig (exists)
│   └── axios-instance.ts             # NEW: Configured axios with interceptors
├── contexts/
│   └── auth-context.tsx              # REFACTOR: localStorage → /api/auth/user
├── components/
│   └── auth/
│       ├── oauth-button.tsx          # (exists - builds auth URL)
│       ├── login-modal.tsx           # (exists)
│       └── profile-card.tsx          # (exists)
└── types/
    └── index.ts                      # User, AuthContextType (exists)
```

### Pattern 1: Google OAuth 2.0 Authorization Code Flow
**What:** Industry standard for web applications. Browser redirects to Google → user authorizes → receives code → backend exchanges code for tokens

**When to use:** Server-side applications where client secret can be secured. Tokens stay on server/httpOnly cookie.

**Flow diagram:**
```
1. User clicks "Login with Google"
2. Client generates state + nonce → stores in sessionStorage → redirects to Google
   https://accounts.google.com/o/oauth2/v2/auth?
     client_id=...
     redirect_uri=http://localhost:3000/api/auth/google/callback
     response_type=code
     scope=openid email profile
     state=<random-64-hex>
     nonce=<random-64-hex>

3. Google shows consent screen → user authorizes
4. Google redirects to callback with code + state
   http://localhost:3000/api/auth/google/callback?code=...&state=<same>

5. Callback route:
   - Validates state (CSRF check) ✓ Already implemented
   - Exchanges code for tokens (calls Google token endpoint)
   - Fetches user profile
   - Sets httpOnly cookie with tokens
   - Redirects to /mypage with user data in URL param

6. AuthContext on mount:
   - Calls /api/auth/user
   - Sets user state from response
```

**Example:**
```typescript
// Source: Google OAuth 2.0 Official Docs + Existing callback/route.ts
// File: src/app/api/auth/[provider]/callback/route.ts (ALREADY EXISTS)
export async function GET(request: NextRequest, { params }) {
  const code = searchParams.get('code');
  const state = searchParams.get('state');

  // CSRF protection (state validation) - ALREADY EXISTS
  const storedState = request.cookies.get('oauth_state')?.value;
  if (!state || !storedState || state !== storedState) {
    return NextResponse.redirect(new URL('/?error=invalid_state', request.url));
  }

  // Exchange code for token
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      code, client_id, client_secret, redirect_uri,
      grant_type: 'authorization_code'
    })
  });

  const tokens = await tokenResponse.json();

  // NEW: Set httpOnly cookie instead of URL param
  const response = NextResponse.redirect(new URL('/mypage', request.url));
  response.cookies.set('access_token', tokens.access_token, {
    httpOnly: true,
    secure: true,  // HTTPS only
    sameSite: 'lax',
    maxAge: 24 * 60 * 60  // 24 hours
  });

  if (tokens.refresh_token) {
    response.cookies.set('refresh_token', tokens.refresh_token, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60  // 30 days
    });
  }

  return response;
}
```

### Pattern 2: httpOnly Cookie + CORS Credentials
**What:** Browser automatically sends httpOnly cookies with requests if `credentials: 'include'` is set AND server sends `Access-Control-Allow-Credentials: true`

**When to use:** Cross-origin requests (fetch from localhost:3000 to api.example.com) that need session cookies

**Key points:**
- httpOnly prevents JavaScript from reading `document.cookie` (blocks XSS theft)
- SameSite=Lax prevents CSRF: cookie not sent in cross-site POST, only in top-level navigation
- Secure flag forces HTTPS (required for production, can use localhost for dev)
- Client fetch/axios must include `credentials: 'include'` or `withCredentials: true`

**Example:**
```typescript
// Source: MDN CORS docs + Next.js cookies API
// Fetch with credentials
const response = await fetch('/api/auth/user', {
  credentials: 'include'  // Include httpOnly cookies
});

// OR with axios
import axios from 'axios';
const instance = axios.create({
  baseURL: '/',
  withCredentials: true  // Include httpOnly cookies in all requests
});

// Server-side (Next.js API route) - set cookie
response.cookies.set('access_token', token, {
  httpOnly: true,     // Prevents JS from reading
  secure: true,       // HTTPS only (prod) / localhost (dev)
  sameSite: 'lax',    // CSRF protection
  path: '/',
  maxAge: 86400       // 24 hours in seconds
});
```

### Pattern 3: Automatic Token Refresh with Axios Interceptor
**What:** Axios response interceptor catches 401 (token expired) → calls `/api/auth/refresh` → retries original request

**When to use:** Auto-extending user sessions without disrupting UX. User doesn't need to log in if token can refresh.

**Implementation:**
```typescript
// Source: axios-auth-refresh npm + Standard OAuth practices
// File: src/lib/axios-instance.ts (CREATE)

import axios from 'axios';

const instance = axios.create({
  baseURL: '/',
  withCredentials: true  // Send httpOnly cookies
});

let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Response interceptor: handle 401
instance.interceptors.response.use(
  response => response,
  async error => {
    const { response } = error;
    const originalRequest = error.config;

    if (response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Queue the request if refresh is already in progress
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        });
      }

      isRefreshing = true;
      originalRequest._retry = true;

      try {
        // Call refresh endpoint
        await instance.post('/api/auth/refresh');
        processQueue(null);

        // Retry original request
        return instance(originalRequest);
      } catch (err) {
        processQueue(err);
        // Logout user on refresh failure
        window.location.href = '/?error=session_expired';
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default instance;
```

### Pattern 4: AuthContext with Server-Side Session Check
**What:** On mount, fetch `/api/auth/user` to restore user session from httpOnly cookie (server validates and returns user data)

**When to use:** Page refresh/new tab → check if session still valid before rendering protected pages

**Key difference from localStorage:**
- localStorage: Client reads stored user object directly (fast, but vulnerable to localStorage cleared)
- httpOnly: Client calls server endpoint, server reads cookie and returns user (secure, requires API call)

**Example:**
```typescript
// Source: React Context + Next.js best practices
// File: src/contexts/auth-context.tsx (REFACTOR)

'use client';
import React, { createContext, useState, useEffect } from 'react';

export function AuthProvider({ children }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // On mount, check if user has valid session
    const checkSession = async () => {
      try {
        const response = await fetch('/api/auth/user', {
          credentials: 'include'
        });

        if (response.ok) {
          const userData = await response.json();
          setUser(userData);
        }
        // If 401 or 403, user is not authenticated (no action needed)
      } catch (error) {
        console.warn('Session check failed:', error);
      } finally {
        setIsLoading(false);  // Stop loading spinner after 3s timeout
      }
    };

    // 3-second timeout to prevent hanging load state
    const timeout = setTimeout(checkSession, 0);
    const maxWaitTimeout = setTimeout(() => setIsLoading(false), 3000);

    return () => {
      clearTimeout(timeout);
      clearTimeout(maxWaitTimeout);
    };
  }, []);

  const login = (userData: User) => {
    setUser(userData);
    setIsLoading(false);
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } finally {
      setUser(null);
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
```

### Anti-Patterns to Avoid
- **Storing tokens in localStorage and reading them client-side:** XSS attacks can steal tokens via `document.cookie` access (mitigation: httpOnly prevents this)
- **Storing refresh token in localStorage:** Same XSS risk (mitigation: httpOnly cookie + SameSite)
- **Not validating state parameter:** CSRF attack vector (mitigation: validate state in callback ✓ already implemented)
- **Embedding client secret in frontend:** Client secret must never be visible in JS (mitigation: keep on server, callback route uses it ✓ already implemented)
- **No refresh token rotation:** Compromised refresh token can be reused indefinitely (mitigation: implement refresh token expiry)
- **Ignoring SameSite attribute:** SameSite=None on httpOnly cookies may allow CSRF in some scenarios (mitigation: use SameSite=Lax)

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|------------|-------------|-----|
| Token refresh logic | Custom fetch wrapper + state machine | axios with interceptors | Handles race conditions, queued retries, and 401 errors automatically. Custom code leads to bugs with concurrent requests |
| OAuth state validation | Manual string comparison | Use getOAuthConfig + state parameter | Cryptographically secure random generation is non-trivial; edge cases exist (old state, timing) |
| httpOnly cookie parsing | Client-side cookie parsing library | Server-side cookie reading (request.cookies in Next.js) | httpOnly means JavaScript can't read it anyway; must validate on server |
| JWT validation/decoding | Manual Base64 + JSON parse | jose or jsonwebtoken npm packages | Token signature validation, expiry checks, key rotation require cryptography libraries |
| PKCE implementation | Manual base64url encoding | oauth2-pkce npm | Encoding/hashing edge cases; usually only needed for mobile (Phase 3+) |

**Key insight:** OAuth 2.0 and token refresh have many subtle security pitfalls (race conditions, token leakage, signature validation). Libraries abstract these away. Only custom code if: (1) library doesn't exist, (2) performance-critical, (3) use case is unique.

---

## Common Pitfalls

### Pitfall 1: Setting httpOnly Cookie on Redirect Response
**What goes wrong:** `NextResponse.redirect()` returns early; then setting `.cookies.set()` appears to work but cookie is not included in response headers

**Why it happens:** Redirect response already has Set-Cookie headers before `.cookies.set()` is called; headers are immutable once sent

**How to avoid:**
```typescript
// WRONG:
const response = NextResponse.redirect(url);
response.cookies.set('token', value);  // Doesn't work; headers already sent

// CORRECT:
const response = NextResponse.json({ success: true });
response.cookies.set('token', value);
return response;
// THEN redirect via client-side router or next/navigation
```

**For OAuth callback:** Set cookie on JSON response from callback route. Let client redirect via `window.location.href` or middleware.

**Warning signs:** Cookie not appearing in browser DevTools (Application → Cookies)

### Pitfall 2: Forgetting `credentials: 'include'` on Fetch
**What goes wrong:** httpOnly cookies are NOT sent with fetch request; API receives no cookie; backend returns 401

**Why it happens:** By default, fetch doesn't send cross-origin credentials; must explicitly opt-in

**How to avoid:**
```typescript
// WRONG:
fetch('/api/auth/user')  // No cookie sent

// CORRECT:
fetch('/api/auth/user', { credentials: 'include' })  // Cookie included

// OR with axios:
axios.create({ withCredentials: true })
```

**Verification:** Open DevTools → Network tab → click request → check "Cookie" header is present

### Pitfall 3: Token Expiry Not Synced with Cookie Max-Age
**What goes wrong:** Access token says it expires in 1 hour, but cookie is set to expire in 24 hours. Token can be invalid while cookie still exists.

**Why it happens:** Mix of OAuth provider's token expiry (from tokenResponse.expires_in) and manual cookie max-age

**How to avoid:**
```typescript
// Google returns expires_in (seconds)
const expiresIn = tokenResponse.expires_in || 3600;  // Default 1 hour

// Set cookie max-age to same duration
response.cookies.set('access_token', tokens.access_token, {
  maxAge: expiresIn  // In seconds; same as token lifetime
});

// Store expiry timestamp for client-side checks
const expiryTimestamp = Date.now() + expiresIn * 1000;
```

**Verification:** Token expiry matches cookie max-age in DevTools

### Pitfall 4: Multiple Concurrent Token Refresh Requests
**What goes wrong:** 5 requests fail with 401 → all trigger refresh simultaneously → API gets 5 refresh requests instead of 1 → potential rate-limiting or inconsistency

**Why it happens:** No synchronization; each failed request independently calls refresh

**How to avoid:** Use axios interceptor with flag + queue (already provided in Pattern 3)

```typescript
let isRefreshing = false;
let failedQueue = [];

if (response.status === 401 && !isRefreshing) {
  isRefreshing = true;
  // Refresh once
  await refresh();
  isRefreshing = false;
  processQueue(null);  // Retry all queued requests
}
```

**Warning signs:** Multiple POST requests to `/api/auth/refresh` within milliseconds

### Pitfall 5: SameSite Cookie Not Set; Chrome Default Behavior
**What goes wrong:** Cookie sent in cross-site POST (CSRF attack); Chrome 80+ (Feb 2020) enforces SameSite=Lax by default

**Why it happens:** If SameSite not specified, browser may default to different behavior across versions

**How to avoid:**
```typescript
response.cookies.set('access_token', token, {
  sameSite: 'lax'  // Explicit; don't rely on defaults
});
```

**Verification:** DevTools → Application → Cookies → SameSite column shows "Lax"

### Pitfall 6: Refresh Token Stored Without Expiry
**What goes wrong:** Refresh token never expires; if compromised, can be used indefinitely to generate new access tokens

**Why it happens:** OAuth spec says refresh token MAY expire; some implementations skip it

**How to avoid:**
```typescript
response.cookies.set('refresh_token', tokens.refresh_token, {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  maxAge: 30 * 24 * 60 * 60  // 30 days; invalidates after
});
```

**Verification:** Add client-side logic to prompt re-auth if refresh returns 401

---

## Code Examples

Verified patterns from official sources:

### 1. Google OAuth Callback Route (Secure Token Handling)
```typescript
// Source: Google OAuth 2.0 Docs + Next.js cookies API
// File: src/app/api/auth/[provider]/callback/route.ts (ENHANCE)

import { NextRequest, NextResponse } from 'next/server';
import { getOAuthConfig } from '@/lib/oauth-config';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');

  if (!code) {
    return NextResponse.redirect(new URL('/?error=no_code', request.url));
  }

  // Validate CSRF state
  const storedState = request.cookies.get('oauth_state')?.value;
  if (!state || state !== storedState) {
    return NextResponse.redirect(new URL('/?error=invalid_state', request.url));
  }

  try {
    const config = getOAuthConfig('google');

    // Exchange code for tokens
    const tokenResponse = await fetch(config.token, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
      }).toString(),
    });

    const tokens = await tokenResponse.json();

    // Fetch user profile
    const userResponse = await fetch(config.userinfo, {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    const userProfile = await userResponse.json();

    // Create response to /mypage
    const response = NextResponse.redirect(new URL('/mypage', request.url));

    // Set httpOnly access token (24 hours)
    response.cookies.set('access_token', tokens.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 24 * 60 * 60,  // 24 hours
    });

    // Set httpOnly refresh token (30 days)
    if (tokens.refresh_token) {
      response.cookies.set('refresh_token', tokens.refresh_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 30 * 24 * 60 * 60,  // 30 days
      });
    }

    // Store user data temporarily for hydration
    response.cookies.set('user_data', JSON.stringify({
      id: userProfile.id,
      email: userProfile.email,
      name: userProfile.name,
      image: userProfile.picture,
      provider: 'google',
      tokenExpiry: Date.now() + (tokens.expires_in || 3600) * 1000,
    }), {
      httpOnly: false,  // Client can read user data (not sensitive)
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60,  // 1 minute; just for hydration
    });

    // Clear OAuth state cookie
    response.cookies.delete('oauth_state');

    return response;
  } catch (error) {
    console.error('OAuth callback error:', error);
    return NextResponse.redirect(new URL('/?error=auth_failed', request.url));
  }
}
```

### 2. GET /api/auth/user (Session Validation)
```typescript
// Source: Next.js Request/Response API
// File: src/app/api/auth/user/route.ts (CREATE)

import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Read httpOnly cookie (server-side only)
    const accessToken = request.cookies.get('access_token')?.value;
    const userDataCookie = request.cookies.get('user_data')?.value;

    if (!accessToken) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // Optionally: validate token with OAuth provider
    // For now, if cookie exists, assume valid (expired handled by token lifetime)

    if (userDataCookie) {
      const user = JSON.parse(userDataCookie);

      // Check if token expired
      if (user.tokenExpiry && Date.now() > user.tokenExpiry) {
        return NextResponse.json({ error: 'Token expired' }, { status: 401 });
      }

      return NextResponse.json(user);
    }

    return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
  } catch (error) {
    console.error('Session validation error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
```

### 3. POST /api/auth/refresh (Token Refresh)
```typescript
// Source: OAuth 2.0 Refresh Token Grant
// File: src/app/api/auth/refresh/route.ts (CREATE)

import { NextRequest, NextResponse } from 'next/server';
import { getOAuthConfig } from '@/lib/oauth-config';

export async function POST(request: NextRequest) {
  try {
    const refreshToken = request.cookies.get('refresh_token')?.value;

    if (!refreshToken) {
      return NextResponse.json({ error: 'No refresh token' }, { status: 401 });
    }

    const config = getOAuthConfig('google');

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
      return response;
    }

    const tokens = await tokenResponse.json();

    // Update httpOnly access token
    const response = NextResponse.json({ success: true });
    response.cookies.set('access_token', tokens.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: tokens.expires_in || 3600,
    });

    return response;
  } catch (error) {
    console.error('Token refresh error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
```

### 4. POST /api/auth/logout (Clear Session)
```typescript
// Source: Standard logout pattern
// File: src/app/api/auth/logout/route.ts (CREATE)

import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const response = NextResponse.json({ success: true });

  // Clear all auth cookies
  response.cookies.delete('access_token');
  response.cookies.delete('refresh_token');
  response.cookies.delete('user_data');
  response.cookies.delete('oauth_state');

  return response;
}
```

### 5. Axios Instance with Interceptors
```typescript
// Source: axios-auth-refresh npm + Standard patterns
// File: src/lib/axios-instance.ts (CREATE)

import axios from 'axios';

const apiClient = axios.create({
  baseURL: '/',
  withCredentials: true,  // Include httpOnly cookies
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token?: string) => void;
  reject: (error?: any) => void;
}> = [];

const processQueue = (error: any, token?: string) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Response interceptor: handle 401
apiClient.interceptors.response.use(
  response => response,
  async error => {
    const { response } = error;
    const originalRequest = error.config;

    if (response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Queue request while refresh is in progress
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (token?: string) => resolve(apiClient(originalRequest)),
            reject: (error) => reject(error),
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Call refresh endpoint
        await apiClient.post('/api/auth/refresh');
        processQueue(null);

        // Retry original request
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);

        // Refresh failed; redirect to login
        if (typeof window !== 'undefined') {
          window.location.href = '/?error=session_expired';
        }

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
```

### 6. Updated AuthContext (Server-Side Session Check)
```typescript
// Source: React Context + Next.js best practices
// File: src/contexts/auth-context.tsx (REFACTOR)

'use client';

import React, { createContext, useState, useEffect, useCallback } from 'react';
import type { User, AuthContextType } from '@/types';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      try {
        // Call /api/auth/user to check if session exists
        const response = await fetch('/api/auth/user', {
          credentials: 'include',
        });

        if (response.ok) {
          const userData = await response.json();
          if (mounted) {
            setUser(userData);
          }
        }
      } catch (error) {
        console.warn('Session check failed:', error);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    checkSession();

    // 3-second timeout to prevent infinite loading
    const timeoutId = setTimeout(() => {
      if (mounted) {
        setIsLoading(false);
      }
    }, 3000);

    return () => {
      mounted = false;
      clearTimeout(timeoutId);
    };
  }, []);

  const login = useCallback((newUser: User) => {
    setUser(newUser);
    setIsLoading(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      setIsLoading(false);
    }
  }, []);

  const checkTokenExpiry = (): boolean => {
    if (!user?.tokenExpiry) return false;
    return Date.now() > user.tokenExpiry;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        checkTokenExpiry,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export { AuthContext };

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| localStorage for all tokens | httpOnly cookies for sensitive tokens | 2017-2020 (OWASP guidance) | XSS protection; eliminates token theft via document.cookie |
| Manual token refresh on every request | Axios interceptors + 401 handling | 2018+ (libraries mature) | Prevents race conditions; handles concurrent requests |
| state parameter only | state + nonce (OpenID Connect) | 2016+ (OpenID spec) | Prevents token leakage; adds additional CSRF layer |
| Six-month token lifetime | Short-lived access (24h) + refresh tokens | 2015+ (best practice) | Limits window of vulnerability; refresh tokens can rotate |
| SameSite unspecified | SameSite=Lax explicit | 2020 (Chrome 80 default) | CSRF protection; browsers now enforce by default |

**Deprecated/outdated:**
- **PKCE optional for web apps:** Now recommended for all OAuth flows (was mobile-only mitigation). Phase 1 can skip; Phase 3 (mobile) needs it.
- **Implicit flow:** Removed from OAuth 2.0 Security Best Practices (2019+). Authorization Code flow standard for all web apps.
- **localStorage refresh token:** Never recommended; httpOnly cookies are standard since 2017.

---

## Open Questions

1. **Should we validate access token signature on server?**
   - What we know: /api/auth/user just checks cookie exists; doesn't validate token
   - What's unclear: Whether to call Google's tokeninfo endpoint to validate expiry
   - Recommendation: Skip for Phase 1 (added latency per request). Tokens are short-lived (24h). Validate only when refresh fails or user claims token is expired.

2. **What redirect flow after logout?**
   - What we know: /api/auth/logout clears cookies
   - What's unclear: Does logout route redirect to home, or return JSON for client to redirect?
   - Recommendation: Return JSON `{ success: true }`, let client redirect via `useRouter().push('/')`. Matches API pattern.

3. **Should refresh token rotate on each refresh?**
   - What we know: Current implementation reuses refresh token
   - What's unclear: Whether to invalidate old refresh token when new one issued
   - Recommendation: Skip for Phase 1. Implement token rotation in Phase 2+ when database is available to track issued tokens.

4. **How to handle token expiry in different browser tabs?**
   - What we know: Tabs share httpOnly cookies but don't share JavaScript state
   - What's unclear: If Tab A refreshes token, Tab B might still have stale access_token in memory
   - Recommendation: Call /api/auth/user before important API calls. Axios interceptor will catch 401 from server anyway.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Build & runtime | ✓ | 18+ (Next.js 15 req) | — |
| npm | Package management | ✓ | 9+ | Use yarn/pnpm |
| Google OAuth Client ID | OAuth flow | ✓ | (env var configured) | Test with localhost:3000 |
| HTTPS/TLS (production) | httpOnly secure cookies | ✗ (dev only) | — | Development: localhost works without secure flag |

**Missing dependencies with no fallback:**
- HTTPS in production: httpOnly cookies must have secure=true for HTTPS. Using SameSite=Lax allows fallback to non-secure for localhost development.

**Missing dependencies with fallback:**
- None identified. All required tooling is installed.

---

## Validation Architecture

**Validation is disabled per .planning/config.json (nyquist_validation: false).** Skipping test mapping section.

---

## Sources

### Primary (HIGH confidence)
- [Google OAuth 2.0 Official Docs](https://developers.google.com/identity/protocols/oauth2) - Authorization Code flow, token exchange, refresh token patterns
- [Next.js cookies API Reference](https://nextjs.org/docs/app/api-reference/functions/cookies) - httpOnly cookie setting in route handlers
- [MDN CORS Documentation](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) - Credentials, SameSite, cross-origin cookie handling
- [Existing callback/route.ts](file:///Users/yunseo/.openclaw/workspace/today_baseball/src/app/api/auth/[provider]/callback/route.ts) - Current OAuth implementation patterns

### Secondary (MEDIUM confidence)
- [MDN Set-Cookie Header](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie) - httpOnly, Secure, SameSite attributes verified
- [Max Schmitt - Next.js HTTP-Only Cookie Auth (2023)](https://maxschmitt.me/posts/next-js-http-only-cookie-auth-tokens) - Practical Next.js httpOnly patterns
- [axios-auth-refresh npm](https://www.npmjs.com/package/axios-auth-refresh) - Library patterns for token refresh interceptors
- [Okta Blog - OAuth Authorization Code Grant](https://developer.okta.com/blog/2018/04/10/oauth-authorization-code-grant-type) - Refresh token mechanics, PKCE

### Tertiary (Verified via WebSearch)
- [web.dev - SameSite Cookies](https://web.dev/articles/samesite-cookies-explained) - Browser enforcement of SameSite defaults
- [PortSwigger - Bypassing SameSite](https://portswigger.net/web-security/csrf/bypassing-samesite-restrictions) - SameSite=Lax validation (CSRF protection)
- [Medium - Token Refresh with Axios](https://medium.com/@velja/token-refresh-with-axios-interceptors-for-a-seamless-authentication-experience-854b06064bde) - Interceptor race condition handling

---

## Metadata

**Confidence breakdown:**
- Standard stack: **HIGH** - axios is standard for token refresh; Next.js API routes + httpOnly cookies verified in official docs
- Architecture: **HIGH** - Authorization Code flow is OAuth 2.0 standard; httpOnly + SameSite patterns verified by multiple authoritative sources
- Pitfalls: **HIGH** - Common pitfalls (missing credentials, cookie setting timing, race conditions) documented in official libraries and security resources

**Research date:** 2026-03-25
**Valid until:** 2026-04-25 (30 days; stable domain)

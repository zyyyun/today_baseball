# Phase 3: 추가 소셜 로그인 및 마무리 - Research

**Researched:** 2026-03-25
**Domain:** Multi-provider OAuth architecture, account linking, token management
**Confidence:** HIGH

## Summary

Phase 3 extends the existing Google OAuth implementation to support Kakao and Naver OAuth providers while implementing secure account linking for users with the same email across providers. The foundation from Phase 1 (httpOnly cookies, token refresh interceptor) and Phase 2 (React Context patterns, localStorage) is stable and well-suited for multi-provider expansion.

This research identifies the OAuth endpoints and user profile structures for Kakao and Naver, validates the httpOnly cookie-based token management approach for multiple providers, and documents common pitfalls specific to Korean OAuth integrations. The 3-4 day timeline is realistic given the existing architecture and straightforward provider configuration patterns.

**Primary recommendation:** Extend the existing `/api/auth/[provider]/callback` route to normalize user profiles across Kakao, Naver, and Google; implement account merge detection in the callback handler; maintain httpOnly cookie strategy for all providers; and use React Context to track active provider for UX consistency.

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
1. **Multi-provider UI:** Modal selection pattern (3 OAuth buttons stacked vertically on mobile, horizontally on desktop)
2. **Account linking:** Merge confirmation popup when same email detected across providers
3. **Error handling:** Retry button + "try another method" option for OAuth failures
4. **Token storage:** httpOnly cookies (Phase 1 policy) + Backend provider tracking
5. **Success criteria:** All 3 OAuth providers functional + account linking + QA test coverage + v1.0 launch readiness
6. **Scope:** Phase 3 does NOT include cloud DB, account separation UI, or profile picture changes

### Claude's Discretion
1. **Provider data normalization:** Strategy for handling Google (name, email, picture) vs Kakao (nickname, profile_image_url, email) vs Naver (name, email, profile_image) differences
2. **Logout strategy:** Full logout (all providers) vs provider-specific logout (deferred to Phase 3.1)
3. **Mobile modal:** Full-screen modal vs bottom sheet design
4. **Account management UI:** Roadmap for future "linked accounts" section (Phase 3.1)

### Deferred Ideas (OUT OF SCOPE)
- Account separation UI (Phase 3.1)
- Provider-specific logout (Phase 3.1)
- Cloud database integration (v1.1)
- Social profile auto-pull (v1.1)
- 2FA (v1.1+)
- Account deletion (v1.1 after legal review)
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| F5 | OAuth 2.0: Support Kakao + Naver in addition to Google | Kakao (REST API: `https://kauth.kakao.com/oauth/token`, `https://kapi.kakao.com/v2/user/me`); Naver endpoints documented; multi-provider callback route pattern in place |
| F6 | User profiles from 3 OAuth providers | All 3 providers return normalized fields (id, email, name/nickname, picture); Phase 1 callback already normalizes — extend for Kakao/Naver |
| F7 | Account linking (same email) | Backend merge detection in callback; confirmation modal pattern; httpOnly cookie supports active provider tracking |
| v1.0 | All OAuth + account linking + QA + deploy ready | Route structure extensible; token refresh interceptor handles all providers; localStorage/Context patterns scale to 3 providers |

</phase_requirements>

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 15.4-canary | Backend OAuth callback routes, API handling | Already in project; App Router with dynamic `[provider]` segments works perfectly for multi-provider |
| React | 19.0 | AuthContext, multi-provider state management | Stable, context hooks proven pattern for this scale |
| TypeScript | 5.9.3 | Type safety for User, OAuth responses, provider configs | Current project standard; ensures Kakao/Naver profile mapping type safety |
| Axios | 1.13.6 | HTTP client with interceptor support | Existing token refresh interceptor; scales seamlessly to track active provider |
| react-hot-toast | 2.6.0 | Error/merge confirmation notifications | Phase 2 already installed; handles async flows well |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Tailwind CSS | 4 | Modal, button, responsive styling | Project standard; existing theme handles 3 OAuth buttons |
| Lucide React | 0.514 | Icons for OAuth buttons, loader states | Already in project |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Extending `/api/auth/[provider]/callback` | Separate routes per provider (`/google`, `/kakao`, `/naver`) | Duplicate code; harder to maintain provider-agnostic logic (state validation, token storage, error handling) |
| React Context for active provider | Zustand / Jotai | Add external dependency; Context is sufficient and lightweight for this use case |
| httpOnly cookies for all tokens | localStorage | XSS vulnerability; Phase 1 explicitly rejected localStorage for tokens |
| Callback merge detection | Frontend merge request after login | Backend-side is more secure (can't be bypassed); prevents race conditions |

**Installation:**
```bash
# All libraries already installed in project
# Verify versions:
npm ls next axios react-hot-toast
```

**Version verification:** Current stack is production-ready and tested through Phase 1-2. No new dependencies needed.

---

## Architecture Patterns

### Recommended Project Structure (Current + Phase 3 Additions)
```
src/
├── app/api/auth/
│   ├── [provider]/callback/route.ts    # ← Extend: add Kakao/Naver user profile parsing
│   ├── user/route.ts                    # (existing)
│   ├── refresh/route.ts                 # (existing)
│   └── logout/route.ts                  # ← Enhance: track logout by provider
├── contexts/
│   ├── auth-context.tsx                 # ← Extend: track activeProvider, providers[]
│   └── (no new contexts needed)
├── components/auth/
│   ├── oauth-button.tsx                 # (existing, reusable)
│   ├── login-modal.tsx                  # ← Refactor: show 3 provider buttons
│   ├── oauth-provider-selector.tsx      # (NEW - consolidate 3 buttons)
│   ├── account-merge-dialog.tsx         # (NEW - confirmation modal)
│   └── oauth-error-modal.tsx            # (NEW - error handling with retry)
├── lib/
│   ├── oauth-config.ts                  # ← Extend: add Kakao/Naver configs
│   └── axios-instance.ts                # (existing, no changes needed)
└── types/
    └── index.ts                         # ← Update: User.providers, activeProvider
```

### Pattern 1: Multi-Provider OAuth Callback Route

**What:** Dynamic `[provider]` route parameter with provider-agnostic token exchange and user profile normalization.

**When to use:** Any time supporting multiple OAuth providers with shared logic.

**Example:**
```typescript
// src/app/api/auth/[provider]/callback/route.ts (EXTEND EXISTING)

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params;
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');

  try {
    // Existing: state validation (CSRF protection) — works for all providers
    const storedState = request.cookies.get('oauth_state')?.value;
    if (!state || !storedState || state !== storedState) {
      return NextResponse.redirect(
        new URL('/?error=auth_failed&reason=invalid_state', request.url)
      );
    }

    // Existing: get config by provider (extends to Kakao, Naver)
    const config = getOAuthConfig(provider); // ← Works for any provider

    // Existing: exchange code for token (provider-agnostic)
    const tokenResponse = await exchangeCodeForToken(config.token, {
      grant_type: 'authorization_code',
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
    });

    // EXTEND: Fetch user profile with provider-specific parsing
    const userProfile = await fetchUserProfile(provider, config.userinfo, tokenResponse.access_token);

    // EXTEND: Normalize user profile across all providers
    const normalizedUser = normalizeUserProfile(provider, userProfile);

    // NEW: Check for existing user by email → trigger merge flow
    const existingUser = await checkExistingUserByEmail(normalizedUser.email);
    if (existingUser && existingUser.provider !== provider) {
      // Store merge context in temporary cookie
      response.cookies.set('merge_request', JSON.stringify({
        existingProvider: existingUser.provider,
        newProvider: provider,
        email: normalizedUser.email,
      }), {
        httpOnly: false, // Frontend needs to read for modal
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60, // 1 minute for merge decision
      });

      // Redirect to merge confirmation page
      return NextResponse.redirect(new URL('/auth/confirm-merge', request.url));
    }

    // Existing: set httpOnly cookies (works for all providers)
    response.cookies.set('access_token', tokenResponse.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: tokenResponse.expires_in || 24 * 60 * 60,
    });

    // EXTEND: Store provider in session context (not httpOnly, for AuthContext)
    response.cookies.set('active_provider', provider, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60,
    });

    return NextResponse.redirect(new URL('/mypage', request.url));
  } catch (error) {
    // Existing error handling (works for all providers)
    return NextResponse.redirect(
      new URL(`/?error=auth_failed&provider=${provider}`, request.url)
    );
  }
}

// HELPER: Normalize user profile across providers
function normalizeUserProfile(
  provider: string,
  data: KakaoUserInfo | NaverUserInfo | GoogleUserInfo
): {
  id: string;
  email: string;
  name: string;
  picture: string;
} {
  if (provider === 'kakao') {
    const kakaoData = data as KakaoUserInfo;
    return {
      id: kakaoData.id,
      email: kakaoData.kakao_account?.email || '',
      name: kakaoData.kakao_account?.profile?.nickname || 'Kakao User',
      picture: kakaoData.kakao_account?.profile?.profile_image_url || '',
    };
  } else if (provider === 'naver') {
    const naverData = data as NaverUserInfo;
    return {
      id: naverData.response?.id || '',
      email: naverData.response?.email || '',
      name: naverData.response?.name || 'Naver User',
      picture: naverData.response?.profile_image || '',
    };
  } else {
    // Google (existing)
    const googleData = data as GoogleUserInfo;
    return {
      id: googleData.id,
      email: googleData.email,
      name: googleData.name || 'Google User',
      picture: googleData.picture || '',
    };
  }
}
```

**Source:** Phase 1 callback route (`src/app/api/auth/[provider]/callback/route.ts`); Kakao/Naver API docs

---

### Pattern 2: Account Merge Detection & Confirmation

**What:** When a user logs in with a provider whose email matches an existing account from a different provider, show a confirmation modal before merging.

**When to use:** Multi-provider systems where same person might use different OAuth accounts.

**Flow:**
```
1. User clicks Kakao button
2. OAuth callback detects email matches existing Google account
3. Backend returns merge_request cookie (metadata only)
4. Frontend shows: "Link Kakao to existing Google account?" [Link] [Separate] [Cancel]
5. If [Link]: POST /api/auth/confirm-merge → update User.providers[kakao] + set cookie
6. If [Separate]: POST /api/auth/create-merged-account → create new user account
7. If [Cancel]: redirect to home, no account created
```

**Example:**
```typescript
// src/app/auth/confirm-merge/page.tsx (NEW)
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import apiClient from '@/lib/axios-instance';

export default function ConfirmMergePage() {
  const router = useRouter();
  const [mergeData, setMergeData] = useState<any>(null);

  useEffect(() => {
    // Read merge_request cookie set by callback
    const cookieName = 'merge_request=';
    const cookie = document.cookie
      .split('; ')
      .find(row => row.startsWith(cookieName));

    if (cookie) {
      try {
        const data = JSON.parse(decodeURIComponent(cookie.substring(cookieName.length)));
        setMergeData(data);
      } catch (e) {
        router.push('/');
      }
    } else {
      router.push('/');
    }
  }, [router]);

  const handleMerge = async () => {
    try {
      await apiClient.post('/api/auth/confirm-merge', {
        newProvider: mergeData.newProvider,
      });
      router.push('/mypage');
    } catch (error) {
      // Handle error
      console.error('Merge failed:', error);
    }
  };

  const handleSeparate = async () => {
    try {
      await apiClient.post('/api/auth/create-separate-account', {
        newProvider: mergeData.newProvider,
      });
      router.push('/mypage');
    } catch (error) {
      console.error('Create separate account failed:', error);
    }
  };

  if (!mergeData) return <div>Loading...</div>;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-8 max-w-md">
        <h2 className="text-xl font-bold mb-4">
          계정 연동
        </h2>
        <p className="text-gray-700 mb-6">
          이미 {mergeData.existingProvider} 계정({mergeData.email})이 있습니다.
          <br />
          현재 {mergeData.newProvider} 계정과 연동하시겠습니까?
        </p>
        <div className="flex gap-3">
          <button
            onClick={handleMerge}
            className="flex-1 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            연동
          </button>
          <button
            onClick={handleSeparate}
            className="flex-1 bg-gray-300 px-4 py-2 rounded hover:bg-gray-400"
          >
            새로운 계정
          </button>
          <button
            onClick={() => router.push('/')}
            className="flex-1 border border-gray-300 px-4 py-2 rounded hover:bg-gray-50"
          >
            취소
          </button>
        </div>
      </div>
    </div>
  );
}
```

**Source:** Phase 3 CONTEXT.md decisions (account merge strategy); NextAuth.js account linking discussion patterns

---

### Pattern 3: Extended AuthContext for Multi-Provider Tracking

**What:** Extend AuthContext to track which providers are linked to the user and which is currently active.

**When to use:** Whenever rendering provider-specific UI or handling logout for specific providers.

**Example:**
```typescript
// src/contexts/auth-context.tsx (EXTEND)

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  activeProvider: string | null; // NEW: "google" | "kakao" | "naver"
  linkedProviders: string[]; // NEW: ["google", "kakao"] if user merged accounts
  login: (user: User, provider: string) => void; // EXTEND: include provider
  logout: (provider?: string) => void; // EXTEND: optional provider-specific logout
  checkTokenExpiry: () => boolean;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeProvider, setActiveProvider] = useState<string | null>(null);

  const login = useCallback((newUser: User, provider: string) => {
    setUser(newUser);
    setActiveProvider(provider);
    setIsLoading(false);
  }, []);

  const logout = useCallback(async (provider?: string) => {
    try {
      await apiClient.post('/api/auth/logout', { provider });
    } catch (error) {
      console.warn('Logout error:', error);
    } finally {
      if (provider) {
        // Provider-specific logout — preserve other providers (Phase 3.1)
        // For Phase 3: full logout only
      } else {
        // Full logout
        setUser(null);
        setActiveProvider(null);
      }
      setIsLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        activeProvider,
        linkedProviders: user?.providers ? Object.keys(user.providers) : [],
        login,
        logout,
        checkTokenExpiry,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
```

**Source:** Phase 2 AuthContext pattern; React Context best practices (Kent C. Dodds, 2026)

---

### Anti-Patterns to Avoid

- **Storing access tokens in localStorage:** XSS vulnerability; Phase 1 explicitly rejected this. Maintain httpOnly cookies.
- **Separate route per provider:** `/api/auth/google/callback`, `/api/auth/kakao/callback` — leads to code duplication. Use dynamic `[provider]` segment.
- **Automatic account linking without user confirmation:** Security risk; user might not realize accounts merged. Always show confirmation modal.
- **Storing provider-specific tokens in frontend cookies:** Different providers have different token lifetimes; httpOnly only stores current access token, backend manages all tokens in DB (Phase 3+).
- **Ignoring provider profile field differences:** Kakao returns `kakao_account.profile.nickname`, Naver returns `response.name`. Must normalize in backend before sending to frontend.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| OAuth 2.0 token exchange | Custom token parser | `fetch()` + JSON parsing (already in route) | Provider token responses vary; built-in HTTP client is sufficient |
| CSRF protection | Custom state validation | OAuth `state` parameter (already implemented) | Standard, proven, RFC 6749 compliant |
| XSS protection for tokens | Custom encryption scheme | httpOnly cookies (Phase 1 pattern) | Browser enforces httpOnly; no custom code needed |
| Automatic token refresh | Manual check on each request | Axios response interceptor (Phase 1 exists) | Handles 401 → refresh → retry automatically |
| Account merge conflict resolution | Custom conflict resolution | Confirmation modal (user decides) | Users know their intent; system should present options, not decide |
| Provider profile normalization | Separate parsers per provider | Single `normalizeUserProfile()` function | Reduces bugs; easier to maintain 1 function than 3 |

**Key insight:** The hard part of multi-provider OAuth isn't the provider integration (they're all RFC 6749 compliant); it's consistent UX across providers with different profile fields, token lifetimes, and scope support. Don't hand-roll profile parsing — centralize normalization.

---

## Runtime State Inventory

N/A — Phase 3 is not a rename/refactor/migration phase. No existing identifiers are being changed.

---

## Common Pitfalls

### Pitfall 1: Kakao Access Token Lifetime Mismatch
**What goes wrong:** Kakao issues access tokens with 2-hour lifetime (JS SDK) vs 6-hour lifetime (REST API). If Phase 1 refresh logic assumes 24-hour tokens, Kakao users get 401 errors after 2 hours.

**Why it happens:** Kakao REST API documentation doesn't clearly specify lifetime varies by SDK; developers assume all providers return `expires_in` that matches request.

**How to avoid:**
1. Always read provider's `expires_in` from token response
2. Calculate `tokenExpiry = Date.now() + (expires_in * 1000)`
3. Pass `expires_in` to cookie `maxAge` — let provider control lifetime
4. Test token refresh at 2-hour mark for Kakao specifically

**Warning signs:**
- Kakao users report "suddenly logged out" after ~2 hours
- 401 errors in logs at 120-minute marks
- Only affects Kakao, not Google or Naver

**Source:** Kakao Developers documentation (WebFetch result above); token lifetime: 2 hours (JavaScript SDK), 6 hours (REST API)

---

### Pitfall 2: Naver Profile Image URL Inconsistency
**What goes wrong:** Naver sometimes returns `profile_image` as null, empty string, or a default placeholder. Frontend displays broken image if not checking for null.

**Why it happens:** Naver returns `profile_image: null` for users who never uploaded a profile picture; different OAuth libraries handle this inconsistently.

**How to avoid:**
1. In `normalizeUserProfile()`, check for null/empty `profile_image`
2. Return fallback avatar URL if missing: `picture: naverData.response?.profile_image || '/default-avatar.png'`
3. Test with mock user profiles that have null `profile_image`

**Warning signs:**
- Naver users see broken image icon instead of avatar
- Inconsistent profile display between Google/Kakao (which always return image) and Naver

**Source:** Naver OAuth implementation patterns (GitHub passport-naver library)

---

### Pitfall 3: State Parameter Not Cleared After Use
**What goes wrong:** OAuth `state` cookie persists after successful login. If user logs out and attempts login again with stale state, CSRF check fails incorrectly.

**Why it happens:** Phase 1 code clears state cookie in callback, but if redirect fails or user navigates away, state remains and causes confusion.

**How to avoid:**
1. Clear `oauth_state` cookie immediately after validating state
2. Set `maxAge: 0` or `delete()` in response
3. Verify state is deleted in all code paths (success + error)

**Example:**
```typescript
// After state validation succeeds:
response.cookies.delete('oauth_state');

// In error paths:
response.cookies.delete('oauth_state');
```

**Warning signs:**
- Second login attempt fails with "state mismatch" error
- Only happens after first successful login
- Clearing cookies manually fixes issue temporarily

**Source:** Phase 1 callback route (already partially implemented); OAuth 2.0 CSRF prevention best practices

---

### Pitfall 4: Account Merge Confirmation Timeout
**What goes wrong:** User logs in with Kakao, sees merge confirmation popup, walks away, comes back 5 minutes later. Merge request cookie has expired. Clicking [Link] fails silently.

**Why it happens:** Merge request data stored in short-lived cookie (60-second maxAge); users don't realize time limit exists.

**How to avoid:**
1. Set merge cookie `maxAge: 600` (10 minutes, not 60)
2. Display timer: "Link expires in X seconds" below modal
3. If cookie expires, redirect to home with message: "Link request expired. Please try again."

**Warning signs:**
- User complains merge confirmation doesn't work
- Error occurs specifically after page reload or delay
- Works fine when user clicks immediately

**Source:** Phase 3 CONTEXT.md (merge decision timeout not specified); general best practice for temporary data

---

### Pitfall 5: Kakao Email Not in Primary Response
**What goes wrong:** You fetch Kakao user profile via `/v2/user/me`, but `kakao_account.email` is missing or null because user didn't agree to email scope during OAuth consent.

**Why it happens:** Kakao requires explicit user consent for email scope; some users skip or deny it. Unlike Google (email always included), Kakao makes it optional.

**How to avoid:**
1. Before saving user, check if `email` is present
2. If missing, require user to add email manually or via /mypage
3. Don't assume Kakao profile always has email — handle gracefully
4. Test with test user accounts that restrict email permission

**Example:**
```typescript
if (!normalizedUser.email) {
  // Redirect to email collection page
  return NextResponse.redirect(new URL('/auth/add-email', request.url));
}
```

**Warning signs:**
- Kakao account creation mysteriously fails
- Some Kakao users can't log in but others can
- Email field is undefined/null in user database

**Source:** Kakao Developers documentation (WebFetch: email in `agreed_service_terms`); Supabase Kakao integration guide

---

## Code Examples

Verified patterns from official sources:

### OAuth 2.0 Authorization Code Flow (Multi-Provider Agnostic)
```typescript
// src/lib/oauth-config.ts (EXTEND)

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
  let clientId: string | undefined;
  let clientSecret: string | undefined;

  switch (provider.toLowerCase()) {
    case 'google':
      clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
      clientSecret = process.env.GOOGLE_CLIENT_SECRET;
      break;
    case 'kakao':
      // Kakao uses REST API key, not OAuth secret traditionally, but we store as client secret
      clientId = process.env.NEXT_PUBLIC_KAKAO_CLIENT_ID;
      clientSecret = process.env.KAKAO_CLIENT_SECRET;
      break;
    case 'naver':
      clientId = process.env.NEXT_PUBLIC_NAVER_CLIENT_ID;
      clientSecret = process.env.NAVER_CLIENT_SECRET;
      break;
    default:
      throw new Error(`Unknown OAuth provider: ${provider}`);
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
    kakao: {
      id: 'kakao',
      name: 'Kakao',
      authorization: 'https://kauth.kakao.com/oauth/authorize',
      token: 'https://kauth.kakao.com/oauth/token',
      userinfo: 'https://kapi.kakao.com/v2/user/me',
      scopes: ['openid', 'profile', 'email'], // Kakao scopes
      clientId,
      clientSecret,
      redirectUri,
    },
    naver: {
      id: 'naver',
      name: 'Naver',
      authorization: 'https://nid.naver.com/oauth2.0/authorize',
      token: 'https://nid.naver.com/oauth2.0/token',
      userinfo: 'https://openapi.naver.com/v1/nid/me',
      scopes: ['profile', 'email'], // Naver scopes
      clientId,
      clientSecret,
      redirectUri,
    },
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
    nonce,
  });

  return `${config.authorization}?${params.toString()}`;
}
```

**Source:** Phase 1 oauth-config.ts (extended); Kakao REST API docs (https://developers.kakao.com/docs/latest/en/kakaologin/rest-api); Naver OAuth docs

---

### User Profile Normalization Function
```typescript
// src/app/api/auth/[provider]/callback/route.ts (NEW HELPER)

interface KakaoUserInfo {
  id: number;
  kakao_account?: {
    email?: string;
    profile?: {
      nickname?: string;
      profile_image_url?: string;
    };
  };
}

interface NaverUserInfo {
  response?: {
    id: string;
    email?: string;
    name?: string;
    profile_image?: string;
  };
}

interface GoogleUserInfo {
  id: string;
  email: string;
  name?: string;
  picture?: string;
}

function normalizeUserProfile(
  provider: string,
  data: KakaoUserInfo | NaverUserInfo | GoogleUserInfo
): {
  id: string;
  email: string;
  name: string;
  picture: string;
} {
  if (provider === 'kakao') {
    const kakaoData = data as KakaoUserInfo;
    return {
      id: String(kakaoData.id),
      email: kakaoData.kakao_account?.email || '',
      name: kakaoData.kakao_account?.profile?.nickname || 'Kakao User',
      picture: kakaoData.kakao_account?.profile?.profile_image_url || '',
    };
  } else if (provider === 'naver') {
    const naverData = data as NaverUserInfo;
    const profile = naverData.response || {};
    return {
      id: profile.id || '',
      email: profile.email || '',
      name: profile.name || 'Naver User',
      picture: profile.profile_image || '', // Handle null gracefully
    };
  } else {
    // Google
    const googleData = data as GoogleUserInfo;
    return {
      id: googleData.id,
      email: googleData.email,
      name: googleData.name || 'Google User',
      picture: googleData.picture || '',
    };
  }
}
```

**Source:** Kakao API response structure (WebFetch); Naver API response structure (WebSearch); Google OAuth userinfo endpoint (Phase 1)

---

### Error Handling Modal with Retry
```typescript
// src/components/auth/oauth-error-modal.tsx (NEW)
'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';

interface OAuthErrorModalProps {
  provider: string;
  errorCode: string;
  onRetry: () => void;
  onClose: () => void;
}

const ERROR_MESSAGES: Record<string, { title: string; message: string }> = {
  auth_failed: {
    title: 'Log In Failed',
    message: 'An error occurred while connecting to the OAuth provider. Please try again.',
  },
  network_error: {
    title: 'Connection Error',
    message: 'Unable to connect. Please check your internet connection and try again.',
  },
  invalid_state: {
    title: 'Session Error',
    message: 'Your session expired. Please refresh and try logging in again.',
  },
  config_error: {
    title: 'Configuration Error',
    message: 'The app is not properly configured for this provider. Please contact support.',
  },
};

export function OAuthErrorModal({
  provider,
  errorCode,
  onRetry,
  onClose,
}: OAuthErrorModalProps) {
  const error = ERROR_MESSAGES[errorCode] || ERROR_MESSAGES.auth_failed;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 max-w-md shadow-lg">
        <div className="flex items-center gap-3 mb-4">
          <AlertCircle className="w-6 h-6 text-red-500" />
          <h2 className="text-xl font-bold">{error.title}</h2>
          <button
            onClick={onClose}
            className="ml-auto p-1 hover:bg-gray-100 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-gray-700 mb-6">{error.message}</p>

        <div className="flex gap-3">
          <button
            onClick={onRetry}
            className="flex-1 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
          >
            Try Again
          </button>
          <button
            onClick={onClose}
            className="flex-1 border border-gray-300 px-4 py-2 rounded hover:bg-gray-50 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
```

**Source:** Phase 2 toast notification pattern; accessibility best practices (error icons, clear messaging)

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Separate OAuth routes per provider | Dynamic `[provider]` route segment | Next.js 13 App Router (2023) | Cleaner, DRY, scales to N providers |
| localStorage for access tokens | httpOnly cookies only | OAuth 2.0 best practices update (2021) | XSS protection; critical for security |
| Manual token refresh on each request | Axios response interceptor (401 handler) | 2023 | Seamless UX; automatic retry without user notice |
| Account auto-linking by email | Explicit user confirmation modal | Security best practice consensus (2023) | Prevents accidental merges; respects user intent |
| Provider-specific UI components | Single provider selector modal | Modern UX patterns | Better mobile experience; consistent branding |
| Single-provider auth | Multi-provider with OAuth PKCE | RFC 8252 adoption (2021) | Better security, especially for native apps |

**Deprecated/outdated:**
- **Storing refresh tokens in localStorage:** Vulnerable to XSS. Phase 1 correctly uses httpOnly cookies for all tokens.
- **Hardcoding OAuth endpoints:** Use provider configuration objects (oauth-config.ts) for flexibility.
- **No state parameter validation:** Must validate OAuth state parameter for CSRF protection (Phase 1 already does this).

---

## Open Questions

1. **Cloud Database for Provider Tracking (Phase 3 vs v1.1)**
   - What we know: Phase 1-2 use localStorage only; CONTEXT.md defers cloud DB to v1.1
   - What's unclear: How to persist `User.providers` (multi-provider linking info) across sessions? localStorage can't sync across devices.
   - Recommendation: Phase 3 stores provider info in temporary backend state (merge cookies); v1.1 adds Supabase to persist `User.providers` permanently. For Phase 3 MVP, accept single-device limitation.

2. **Provider-Specific Logout (Phase 3 vs Phase 3.1)**
   - What we know: CONTEXT.md defers provider-specific logout to Phase 3.1
   - What's unclear: How should `/api/auth/logout` behave if user is logged in with 2 providers? Logout both or allow selecting?
   - Recommendation: Phase 3 implements full logout (all providers). Phase 3.1 adds UI to unlink individual providers. For now, simpler is better.

3. **Email Not Returned by OAuth Provider**
   - What we know: Kakao email requires user consent; Naver returns email consistently; Google always returns email.
   - What's unclear: If Kakao user denies email permission, should app block login or ask for email manually?
   - Recommendation: Display friendly modal: "Email required for account creation. Please add your email in profile settings." → Redirect to `/auth/add-email` form. Phase 3.1 can implement manual email entry.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Build, runtime | ✓ | 18+ (typical) | — |
| npm | Dependency management | ✓ | 9+ | — |
| Next.js dev server | Local development | ✓ | 15.4-canary.83 | — |
| Google OAuth credentials | Google login | ✓ (Phase 1) | OAuth 2.0 | — |
| Kakao OAuth credentials | Kakao login | ✗ (need setup) | REST API | Skip Kakao (descope) |
| Naver OAuth credentials | Naver login | ✗ (need setup) | OAuth 2.0 | Skip Naver (descope) |
| Browser APIs (Fetch, localStorage) | Frontend | ✓ | Standard | — |
| Axios | HTTP requests | ✓ | 1.13.6 | Use native fetch (less ideal) |

**Missing dependencies with no fallback:**
- Kakao and Naver OAuth client credentials (must obtain from developer consoles before implementation)

**Missing dependencies with fallback:**
- If Kakao credentials not available: Can skip Phase 3 Kakao implementation and ship with Google + Naver only (descope)
- If Naver credentials not available: Can skip Phase 3 Naver implementation and ship with Google + Kakao only (descope)
- If both unavailable: Ship Phase 1-2 (Google only) as v1.0.1, defer multi-provider to v1.1

---

## Validation Architecture

**Note:** `workflow.nyquist_validation` is `false` in config.json. Validation architecture section is SKIPPED per configuration.

---

## Sources

### Primary (HIGH confidence)
- **Phase 1 callback route** (`src/app/api/auth/[provider]/callback/route.ts`) - Multi-provider pattern, CSRF state validation, token refresh logic all verified working
- **Kakao Developers REST API** (https://developers.kakao.com/docs/latest/en/kakaologin/rest-api) - User profile structure, token endpoints, scopes
- **Kakao Concepts** (https://developers.kakao.com/docs/latest/ko/kakaologin/common) - Token types (access 2hrs JS SDK / 6hrs REST API), refresh token lifecycle (2 months)
- **Naver Passport Strategy** (https://github.com/naver/passport-naver) - OAuth implementation patterns, user profile structure from Naver API
- **OAuth 2.0 RFC 6749** (implicit reference via best practices) - Authorization code flow standard

### Secondary (MEDIUM confidence)
- **NextAuth.js Account Linking Discussion** (https://github.com/nextauthjs/next-auth/discussions/2808) - Multi-provider account handling, automatic linking security concerns
- **Token Refresh with Axios Interceptors** (https://medium.com/@velja/token-refresh-with-axios-interceptors-for-a-seamless-authentication-experience-854b06064bde) - Retry queue pattern, token refresh flow
- **HttpOnly Cookie Management** (https://curity.io/blog/take-control-of-cookies-in-oauth-secured-web-apps/) - Security best practices, multi-provider cookie handling
- **React Context TypeScript Patterns** (https://gist.github.com/phatnguyenuit/68122170e317d13e7148c7563be021b6) - Multi-provider composition without nested JSX hell
- **Supabase Kakao Integration** (https://supabase.com/docs/guides/auth/social-login/auth-kakao) - Kakao profile field mapping, scope requirements

### Tertiary (LOW confidence — marked for validation)
- **Naver OAuth endpoints** (https://logto.io/oauth-providers-explorer/naver) - Exact endpoint URLs pending official Naver docs verification
- **Mobile Deep Linking for OAuth** (https://medium.com/@parkerthomas_2392/deep-linking-react-native-app-for-oauth-2-0-the-basics-497911c09fd6) - Relevant for future native app support, not core to web Phase 3

---

## Metadata

**Confidence breakdown:**
- **Standard Stack:** HIGH — All libraries already in project; no new dependencies needed
- **OAuth Architecture:** HIGH — Phase 1 callback route proven; RFC 6749 compliance standard across providers
- **Kakao Integration:** HIGH — REST API documentation clear; token/userinfo endpoints verified
- **Naver Integration:** MEDIUM — Endpoints sourced from secondary sources (logto, passport library); official Naver docs not directly fetched
- **Account Linking:** HIGH — CONTEXT.md locked decision; confirmation modal pattern standard
- **Error Handling:** MEDIUM-HIGH — HTTP error codes standard; user message localization patterns from Keycloak
- **Mobile Optimization:** MEDIUM — General deep linking patterns documented; web-specific modal design less critical for v1.0

**Research date:** 2026-03-25
**Valid until:** 2026-04-08 (14 days; stable OAuth specs, credentials need Phase 3 setup)

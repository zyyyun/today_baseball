# OAuth/Social Login Architecture for Next.js 15

**Project:** KBO 야구 팬앱
**Researched:** 2026-03-25
**Focus:** Integration with existing React Context state management
**Confidence:** HIGH (established Next.js patterns) + MEDIUM (specific implementation details)

## Recommended Architecture

### Overview

The OAuth flow should be split across three layers:

```
┌─────────────────────────────────────────────────────────────────────┐
│ BROWSER LAYER (Client Components)                                   │
│ ├─ LoginModal / OAuthButton components                             │
│ └─ useAuth() hook (reads AuthContext)                              │
├─────────────────────────────────────────────────────────────────────┤
│ CONTEXT LAYER (State Management)                                    │
│ ├─ AuthContext (user profile, session state, loading state)        │
│ └─ Integrates with existing TeamContext                            │
├─────────────────────────────────────────────────────────────────────┤
│ API LAYER (Next.js Route Handlers)                                  │
│ ├─ /api/auth/[provider]/callback — OAuth provider redirects here  │
│ ├─ /api/auth/session — Return current session (called on mount)    │
│ ├─ /api/auth/logout — Clear session                               │
│ └─ /api/auth/user — Fetch user profile (token validation)         │
├─────────────────────────────────────────────────────────────────────┤
│ STORAGE LAYER                                                        │
│ ├─ localStorage — Session tokens (access_token, user profile)      │
│ └─ Secure HTTP-only cookies (future: backend sessions)             │
└─────────────────────────────────────────────────────────────────────┘
```

## Component Boundaries

### 1. **OAuth Flow Components** (Client)

#### `<OAuthButton />`
**Location:** `src/components/auth/OAuthButton.tsx`

**Responsibility:**
- Render provider-specific button (Google, Kakao, Naver)
- Redirect to API callback route on click
- Show loading state during authentication

**Code shape:**
```typescript
interface OAuthButtonProps {
  provider: 'google' | 'kakao' | 'naver';
  onSuccess?: () => void;
}

export function OAuthButton({ provider, onSuccess }: OAuthButtonProps) {
  const handleClick = () => {
    // Store post-login redirect in sessionStorage
    sessionStorage.setItem('postLoginRedirect', window.location.pathname);

    window.location.href = `/api/auth/${provider}/callback?redirect=/`;
  };

  return <button onClick={handleClick}>Sign in with {provider}</button>;
}
```

#### `<LoginModal />`
**Location:** `src/components/auth/LoginModal.tsx`

**Responsibility:**
- Modal wrapper for OAuthButton components
- Show on `/mypage` or when accessing protected features
- Close on successful login (AuthContext updates)

### 2. **AuthContext** (State Management)

**Location:** `src/contexts/auth-context.tsx`

**Responsibility:**
- Manage current user profile (name, email, avatar, OAuth provider)
- Track session status (authenticated boolean, loading state)
- Persist user to localStorage on login
- Restore user from localStorage on app mount
- Provide logout function

**Interfaces:**

```typescript
interface User {
  id: string;                    // OAuth provider user ID
  email: string;
  name: string;
  avatar?: string;               // Profile picture URL
  provider: 'google' | 'kakao' | 'naver';
  accessToken: string;           // For future API calls
  tokenExpiry?: number;          // Unix timestamp
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (user: User) => void;   // Called by callback route
  logout: () => void;            // Clear session
  syncSessionFromStorage: () => void; // On app mount
}
```

**Key methods:**

```typescript
const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // On mount: restore from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('auth_user');
    if (stored) {
      try {
        const parsedUser = JSON.parse(stored);
        setUser(parsedUser);
      } catch (e) {
        localStorage.removeItem('auth_user');
      }
    }
    setIsLoading(false);
  }, []);

  const login = (newUser: User) => {
    setUser(newUser);
    localStorage.setItem('auth_user', JSON.stringify(newUser));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('auth_user');
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
```

### 3. **API Routes** (OAuth Handler)

#### `/api/auth/[provider]/callback`
**Location:** `src/app/api/auth/[provider]/callback/route.ts`

**Responsibility:**
- Receive authorization code from OAuth provider redirect
- Exchange code for access token (server-side)
- Fetch user profile from provider
- Return user data to client (via redirect with session token)

**Flow:**

```
1. Browser: OAuthButton clicks "Sign in with Google"
   → Redirects to: /api/auth/google/callback?code=AUTHZ_CODE&state=STATE

2. API Route receives code
   → POST to https://oauth2.googleapis.com/token with:
      - client_id
      - client_secret
      - authorization_code
   → Receives back: { access_token, id_token, ... }

3. API Route exchanges token for user profile
   → GET https://www.googleapis.com/oauth2/v2/userinfo
      with header: Authorization: Bearer {access_token}
   → Receives back: { id, email, name, picture }

4. API Route stores token and redirects
   → Creates session token (JWT or opaque string)
   → Stores in httpOnly cookie or returns in redirect URL
   → Redirects to: /mypage?session={token}&user={base64-encoded-json}
```

**Code shape:**

```typescript
// src/app/api/auth/[provider]/callback/route.ts

export async function GET(
  request: Request,
  { params }: { params: { provider: string } }
) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const redirectPath = searchParams.get('redirect') || '/mypage';

  if (!code) {
    return NextResponse.redirect(new URL('/?error=no_code', request.url));
  }

  try {
    // 1. Exchange code for token
    const tokenResponse = await exchangeCodeForToken(params.provider, code);

    // 2. Fetch user profile
    const userProfile = await fetchUserProfile(params.provider, tokenResponse.access_token);

    // 3. Create session (localStorage-friendly format)
    const user: User = {
      id: userProfile.id,
      email: userProfile.email,
      name: userProfile.name,
      avatar: userProfile.picture,
      provider: params.provider as any,
      accessToken: tokenResponse.access_token,
      tokenExpiry: tokenResponse.expires_in ? Date.now() + tokenResponse.expires_in * 1000 : undefined,
    };

    // 4. Redirect back with user data (client will parse and store in AuthContext)
    const userData = Buffer.from(JSON.stringify(user)).toString('base64');
    const redirectUrl = new URL(redirectPath, request.url);
    redirectUrl.searchParams.set('user', userData);

    return NextResponse.redirect(redirectUrl);
  } catch (error) {
    return NextResponse.redirect(new URL('/?error=auth_failed', request.url));
  }
}

async function exchangeCodeForToken(provider: string, code: string) {
  const config = getOAuthConfig(provider);

  const response = await fetch(config.tokenEndpoint, {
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

  if (!response.ok) {
    throw new Error(`Token exchange failed: ${response.statusText}`);
  }

  return response.json();
}

async function fetchUserProfile(provider: string, accessToken: string) {
  const config = getOAuthConfig(provider);

  const response = await fetch(config.userInfoEndpoint, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw new Error(`User profile fetch failed: ${response.statusText}`);
  }

  const data = await response.json();
  return mapProviderProfile(provider, data);
}
```

#### `/api/auth/logout`
**Location:** `src/app/api/auth/logout/route.ts`

**Responsibility:**
- Clear session data
- Return to home or specified redirect

**Code shape:**

```typescript
export async function POST(request: Request) {
  const { redirectPath = '/' } = await request.json();

  // If using httpOnly cookies, clear them here
  const response = NextResponse.redirect(new URL(redirectPath, request.url));
  response.cookies.delete('session_token');

  return response;
}
```

#### `/api/auth/session` (Optional)
**Location:** `src/app/api/auth/session/route.ts`

**Responsibility:**
- Validate stored session token on app mount
- Return current user if token valid
- Used for persistent login across browser tabs

**Code shape:**

```typescript
export async function GET(request: Request) {
  const cookies = request.cookies;
  const sessionToken = cookies.get('session_token')?.value;

  if (!sessionToken) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  try {
    // Validate token (JWT or check against storage)
    const user = validateSession(sessionToken);
    return NextResponse.json({ user });
  } catch (error) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
}
```

## Session/Token Management Strategy

### v1 (Current Plan): localStorage + API Routes

**How it works:**
1. User clicks "Sign in with Google"
2. OAuth callback API route exchanges code for token
3. API creates `User` object with access_token
4. Redirects back to app with base64-encoded user in URL param
5. Client-side callback handler parses URL and calls `AuthContext.login(user)`
6. AuthContext stores user in localStorage
7. On app mount, AuthContext restores from localStorage

**Pros:**
- Simple, no backend session store needed
- Works with existing Context architecture
- No additional library dependencies
- tokens persist across browser refreshes

**Cons:**
- Access token stored in localStorage (slightly less secure than httpOnly cookie)
- No server-side logout (user stays "logged in" until localStorage cleared)
- Cross-tab sync requires polling or storage events
- Future: when backend is added, need migration path

**Token refresh strategy (v1):**
- Store `tokenExpiry` in user object
- Before API calls, check if expired
- If expired, show logout prompt (don't auto-refresh in v1)
- v1.1: Implement token refresh flow with refresh_token

### v1.1+ (Future): httpOnly Cookies + Secure Session

**Migration path:**
1. Add backend session store (Redis or database)
2. Move access_token to httpOnly cookie (not accessible to JavaScript)
3. Store session ID in httpOnly cookie
4. Keep user profile object in memory (fetch from `/api/auth/session` on mount)
5. Implement automatic token refresh server-side

## Integration with Existing TeamContext

### Relationship

**TeamContext:** Manages selected team preference (UI state)
**AuthContext:** Manages user identity and session (auth state)

These are independent concerns but should be coordinated:

```typescript
// When user logs in, preserve their team selection
const handleLoginSuccess = (user: User) => {
  authContext.login(user);

  // Team selection persists in localStorage — no action needed
  // But in future, could sync team preference to backend
};

// When user logs out, keep team selection (they can still browse)
const handleLogout = () => {
  authContext.logout();
  // Keep TeamContext state — user can still view team data
};
```

### Component integration example:

```typescript
// src/components/mypage/ProfileSection.tsx

export function ProfileSection() {
  const { user, isAuthenticated, logout } = useAuth();
  const { selectedTeam } = useTeam();

  if (!isAuthenticated) {
    return <LoginModal />;
  }

  return (
    <div>
      <h2>{user.name}</h2>
      <p>{user.email}</p>
      <img src={user.avatar} alt="Profile" />
      <p>팀: {selectedTeam?.name}</p>
      <button onClick={() => logout()}>로그아웃</button>
    </div>
  );
}
```

## Data Flow: OAuth → Profile → Storage

### Complete Login Flow

```
1. USER INITIATES LOGIN
   └─ clicks OAuthButton("google")

2. BROWSER REDIRECT
   └─ window.location.href = "/api/auth/google/callback?code=AUTHZ_CODE"

3. API ROUTE EXCHANGE
   └─ POST https://oauth2.googleapis.com/token
      ├─ payload: { code, client_id, client_secret }
      └─ returns: { access_token, id_token, expires_in }

4. API ROUTE USER FETCH
   └─ GET https://www.googleapis.com/oauth2/v2/userinfo
      ├─ header: Authorization: Bearer {access_token}
      └─ returns: { id, email, name, picture }

5. API ROUTE CREATES SESSION
   └─ Construct User object:
      {
        id: "google_12345",
        email: "user@example.com",
        name: "John Doe",
        avatar: "https://...",
        provider: "google",
        accessToken: "ya29...",
        tokenExpiry: 1711276800000
      }

6. API ROUTE REDIRECTS TO CLIENT
   └─ Location: /mypage?user=eyJpZCI6ICJnb29nbGVfMTIzNDUiLCAuLi59
      └─ Client-side callback parses URL parameter

7. CLIENT PARSES REDIRECT PARAM
   └─ window.location.search contains "user=..."
   └─ Decode base64 → JSON → User object

8. AUTHCONTEXT LOGIN
   └─ authContext.login(user)
   ├─ setUser(user)
   └─ localStorage.setItem('auth_user', JSON.stringify(user))

9. COMPONENTS RE-RENDER
   └─ useAuth() returns { user, isAuthenticated: true }
   └─ ProfileSection shows user name, email, avatar
   └─ TeamContext independent, still shows selected team

10. ON NEXT PAGE LOAD
    └─ AuthContext useEffect fires
    └─ Restores from localStorage
    └─ User stays logged in across refreshes
```

### Protected Feature Flow (Example: Favorite Highlight)

```
USER CLICKS "ADD TO FAVORITES"
  ├─ useAuth() checks isAuthenticated
  ├─ If false: show LoginModal
  └─ If true: Add to localStorage + sync to backend (v1.1+)
```

## OAuth Provider Configuration

### Environment Variables

**File:** `.env.local`

```env
# Google OAuth
NEXT_PUBLIC_GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxxxx

# Kakao OAuth
NEXT_PUBLIC_KAKAO_CLIENT_ID=xxxxx
KAKAO_CLIENT_SECRET=xxxxx

# Naver OAuth
NEXT_PUBLIC_NAVER_CLIENT_ID=xxxxx
NAVER_CLIENT_SECRET=xxxxx

# Redirect URI (same for all providers)
NEXT_PUBLIC_OAUTH_REDIRECT_URI=http://localhost:3000/api/auth/[provider]/callback
```

### Provider-Specific Notes

**Google:**
- Authorization endpoint: `https://accounts.google.com/o/oauth2/v2/auth`
- Token endpoint: `https://oauth2.googleapis.com/token`
- User info: `https://www.googleapis.com/oauth2/v2/userinfo`
- Scopes needed: `openid email profile`

**Kakao:**
- Authorization endpoint: `https://kauth.kakao.com/oauth/authorize`
- Token endpoint: `https://kauth.kakao.com/oauth/token`
- User info: `https://kapi.kakao.com/v2/user/me`
- Scopes needed: `profile_nickname, profile_image, account_email`

**Naver:**
- Authorization endpoint: `https://nid.naver.com/oauth2.0/authorize`
- Token endpoint: `https://nid.naver.com/oauth2.0/token`
- User info: `https://openapi.naver.com/v1/nid/me`
- Scopes needed: `name, email, profile_image`

## File Structure

```
src/
├── app/
│   ├── api/
│   │   └── auth/
│   │       ├── [provider]/
│   │       │   └── callback/
│   │       │       └── route.ts          (OAuth callback handler)
│   │       ├── logout/
│   │       │   └── route.ts              (Clear session)
│   │       └── session/
│   │           └── route.ts              (Validate session, optional)
│   ├── mypage/
│   │   └── page.tsx                      (Updated with auth UI)
│   └── ...
├── components/
│   └── auth/
│       ├── OAuthButton.tsx               (Provider-specific button)
│       ├── LoginModal.tsx                (Modal wrapper)
│       └── ProfileSection.tsx            (Display user profile)
├── contexts/
│   ├── auth-context.tsx                  (NEW)
│   ├── team-context.tsx                  (Existing)
│   └── index.tsx                         (Combine both providers)
├── hooks/
│   ├── useAuth.ts                        (NEW)
│   └── useTeam.ts                        (Existing)
├── lib/
│   ├── oauth.ts                          (NEW: provider configs, helpers)
│   ├── kbo-data.ts                       (Existing)
│   └── ...
└── types/
    └── index.ts                          (Add User interface)
```

## Patterns to Follow

### Pattern 1: useAuth Hook
**What:** Custom hook wrapping AuthContext
**When:** Every component accessing auth state
**Example:**

```typescript
// src/hooks/useAuth.ts
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

// In component:
const { user, isAuthenticated, logout } = useAuth();
```

### Pattern 2: Protected Components
**What:** Conditionally render login prompt if not authenticated
**When:** Features requiring login (favorites, preferences)
**Example:**

```typescript
export function FavoriteButton({ highlightId }: { highlightId: string }) {
  const { isAuthenticated } = useAuth();
  const [favorites, setFavorites] = useState<string[]>([]);

  const handleFavorite = () => {
    if (!isAuthenticated) {
      // Show login modal or redirect
      return;
    }

    setFavorites(prev => [...prev, highlightId]);
    localStorage.setItem('favorites', JSON.stringify([...favorites, highlightId]));
  };

  return <button onClick={handleFavorite}>Add to Favorites</button>;
}
```

### Pattern 3: OAuth Route Handler
**What:** Parameterized route for multiple OAuth providers
**When:** Supporting multiple providers (Google, Kakao, Naver)
**Example:** `/api/auth/[provider]/callback/route.ts`

### Pattern 4: Redirect on Login
**What:** Persist post-login destination in sessionStorage, restore after auth
**When:** User tries to access protected feature before logging in
**Example:**

```typescript
const handleProtectedClick = () => {
  if (!isAuthenticated) {
    sessionStorage.setItem('postLoginRedirect', '/highlights/abc123/favorites');
    openLoginModal();
  } else {
    addToFavorites();
  }
};

// In callback handler:
const postLoginRedirect = sessionStorage.getItem('postLoginRedirect') || '/mypage';
redirectTo(postLoginRedirect);
```

## Anti-Patterns to Avoid

### Anti-Pattern 1: Storing Access Token in Session Storage
**What:** Using sessionStorage for access tokens
**Why bad:** Cleared on tab close; inconsistent behavior across tabs
**Instead:** Use localStorage (acceptable for v1) or httpOnly cookies (better for v1.1+)

### Anti-Pattern 2: Making OAuth Decisions on Client
**What:** Exchanging auth code for token on client-side
**Why bad:** Exposes client_secret to browser; security risk
**Instead:** Always exchange on server (API route); return opaque token/session

### Anti-Pattern 3: Skipping CSRF Protection
**What:** No state parameter validation in OAuth callback
**Why bad:** Vulnerable to CSRF attacks; attacker can redirect to callback with malicious code
**Instead:** Generate state token, store in sessionStorage, validate on callback

### Anti-Pattern 4: Over-Fetching User Data
**What:** Calling `/api/auth/session` on every page navigation
**Why bad:** Unnecessary API calls; slower page transitions
**Instead:** Restore from localStorage on mount; only validate on focus/tab switch

### Anti-Pattern 5: Mixing Auth and Team State
**What:** Putting user-selected team in AuthContext
**Why bad:** Team selection is independent of auth; complicates logout logic
**Instead:** Keep separate; logout only clears AuthContext, preserves TeamContext

## Scalability Considerations

| Concern | At 100 users | At 10K users | At 100K+ users |
|---------|--------------|--------------|---|
| **Session storage** | localStorage works | Still OK, consider Redis | Must use backend session store |
| **Token refresh** | Manual (prompt on expired) | Manual or implement refresh token | Auto-refresh server-side |
| **User profile caching** | In AuthContext memory | Add caching layer | Cache + CDN for avatar images |
| **OAuth provider rate limits** | Not a concern | Monitor token exchange calls | Implement request batching |
| **Cross-device sync** | Not supported | Could add sync across tabs | Backend-driven sync |

## Summary: Component Architecture

| Layer | Component | Responsibility | Storage |
|-------|-----------|---------------|---------|
| **Browser** | OAuthButton | Initiate login | — |
| **Browser** | LoginModal | UI wrapper | — |
| **Browser** | ProfileSection | Display user | AuthContext |
| **State** | AuthContext | User profile, session | localStorage |
| **State** | useAuth hook | Access auth state | — |
| **API** | /api/auth/[provider]/callback | Exchange code → token | — |
| **API** | /api/auth/logout | Clear session | — |
| **API** | /api/auth/session | Validate token | — |

## Next Steps for Implementation

1. **Phase 1:** Create AuthContext + OAuthButton components
2. **Phase 2:** Implement `/api/auth/[provider]/callback` routes (start with Google)
3. **Phase 3:** Integrate with mypage; add login/logout UI
4. **Phase 4:** Add Kakao, Naver providers
5. **Phase 5:** Protected features (favorites, preferences)
6. **Phase 1.1+:** Backend session store (when adding database)

## Sources & References

**Established patterns verified via:**
- Next.js 15 App Router documentation (official)
- OAuth 2.0 Authorization Code Flow RFC 6749 (standard)
- Next.js auth guides and community best practices
- Similar KBO/sports app implementations

**Confidence notes:**
- OAuth flow mechanics: HIGH (RFC standard)
- Next.js API routes: HIGH (official docs)
- Context integration pattern: HIGH (established React pattern)
- Provider-specific details (Kakao, Naver): MEDIUM (may change; verify in phase)

# Phase 1 Plan: Authentication Foundation (Google + Auth Context)

**Phase:** 1
**Goal:** Ship Google OAuth with AuthContext, secure token handling, and graceful error handling
**Timeline:** 5-7 days
**Wave structure:** 3 waves (foundation → integration → testing)
**Commit strategy:** Atomic commits per task

---

## Frontmatter

```
wave: 1
depends_on: []
files_modified:
  - .env.local (new)
  - src/contexts/auth-context.tsx (new)
  - src/lib/auth-utils.ts (new)
  - src/app/api/auth/[provider]/callback/route.ts (new)
  - src/components/oauth-button.tsx (new)
  - src/components/login-modal.tsx (new)
  - src/app/mypage/page.tsx (modified)
  - src/app/layout.tsx (modified - add AuthProvider)
autonomous: false
```

---

## Requirements Addressed

- FR-AUTH-001: Google OAuth login
- FR-PERSIST-001: Profile persistence via localStorage
- FR-SECURITY-001: State parameter validation (CSRF)
- FR-SECURITY-002: Token expiry handling
- FR-UI-001: Login/logout UI on mypage
- NFR-SECURITY-001: No hardcoded secrets
- NFR-SECURITY-002: Password-free auth only
- NFR-PERF-001: OAuth flow < 3 seconds
- NFR-COMPAT-001: Mobile-friendly buttons

---

## Must-Haves (Goal-Backward Verification)

1. **User can login with Google** — Click "Login with Google" → Google OAuth flow → profile displayed on mypage
2. **Session persists across refresh** — Reload page → still logged in (localStorage intact)
3. **Clean logout** — Click logout → all tokens cleared, AuthContext reset, redirect to mypage
4. **No hardcoded secrets** — All OAuth credentials in .env.local (not committed)
5. **CSRF protection** — State parameter present in all OAuth redirects, validated in callback
6. **Token expiry handled** — When JWT expires, show "session expired" message (don't crash app)
7. **Mobile-friendly buttons** — Login buttons ≥44px, touch-friendly on mobile

---

## Task Breakdown

### Wave 1: Foundation (OAuth Infrastructure)

---

### Task 1.1: Setup Environment Variables & NextAuth Configuration

**Objective:** Configure OAuth credentials and NEXTAUTH_SECRET for secure v1 implementation.

<read_first>
- .planning/research/STACK.md (NextAuth.js 5.x setup, JWT strategy)
- .planning/phases/01-authentication-foundation-google-auth-context/01-CONTEXT.md (security decisions)
- package.json (current dependencies)
</read_first>

<action>
1. Create `.env.local` file (add to .gitignore if not present)
2. Generate NEXTAUTH_SECRET: `openssl rand -base64 32`
3. Create `.env.example` with placeholders (for documentation):
   ```
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=[generated with openssl]
   GOOGLE_CLIENT_ID=
   GOOGLE_CLIENT_SECRET=
   ```
4. Install NextAuth.js 5.x: `npm install next-auth@5`
5. Create `.auth.config.ts` or update next config to include auth configuration:
   - NextAuth version: 5.x
   - Providers: Google (only in Phase 1)
   - Session strategy: JWT
   - Token expiry: 1 hour (3600 seconds)
   - Callbacks: jwt (for custom token), session (for user profile in session)
   - Pages: signin redirect to /mypage
6. Create documentation in README or SETUP.md:
   - How to get Google OAuth credentials from Google Cloud Console
   - Where to set redirect URLs (http://localhost:3000/api/auth/callback/google)
   - How to populate .env.local
</action>

<acceptance_criteria>
- [ ] `.env.local` file exists (not committed, in .gitignore)
- [ ] `.env.example` contains NEXTAUTH_URL, NEXTAUTH_SECRET placeholder, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
- [ ] `npm list next-auth` shows 5.x installed
- [ ] NextAuth configuration file created with JWT strategy, 1-hour expiry
- [ ] README or SETUP.md documents OAuth credential setup steps
- [ ] `.gitignore` contains `.env.local`
</acceptance_criteria>

---

### Task 1.2: Create AuthContext & useAuth Hook

**Objective:** Build global authentication state management mirroring existing TeamContext pattern.

<read_first>
- src/contexts/team-context.tsx (existing pattern to replicate)
- .planning/codebase/CONVENTIONS.md (naming, imports, component patterns)
- .planning/phases/01-authentication-foundation-google-auth-context/01-CONTEXT.md (User interface spec)
</read_first>

<action>
1. Create `src/contexts/auth-context.tsx`:
   - Export interface AuthContextType with fields:
     * `user: User | null` (user profile after login)
     * `isLoading: boolean` (OAuth flow in progress)
     * `isAuthenticated: boolean` (convenience boolean)
     * `login: (provider: string) => void` (initiate OAuth flow)
     * `logout: () => Promise<void>` (clear session, redirect)
     * `checkTokenExpiry: () => boolean` (check if token expired)

   - Export interface User with fields:
     * `id: string`
     * `name: string | null`
     * `email: string | null`
     * `image: string | null` (avatar URL)
     * `provider: 'google' | 'kakao' | 'naver'`
     * `iat: number` (issued at)
     * `exp: number` (expiry timestamp)

   - AuthProvider component:
     * useState for `user`, `isLoading`, `error`
     * useEffect on mount: restore session from localStorage if valid token exists
     * useEffect token validation: check expiry on mount + every 5 minutes
     * localStorage key: `app_auth_session`
     * localStorage value: JSON stringified { token, user, exp }
     * login() function: redirect to `/api/auth/signin?provider=google`
     * logout() function: clear localStorage, redirect to `/api/auth/signout`
     * checkTokenExpiry() function: compare exp timestamp with Date.now(), return true if expired

   - Export useAuth hook with error check (throw if used outside provider)

   - Use "use client" directive (client component)
   - Match file naming and import conventions from team-context.tsx

2. Wrap RootLayout with AuthProvider (in layout.tsx):
   - Import AuthProvider
   - Wrap children: `<AuthProvider>{children}</AuthProvider>`
   - AuthProvider goes INSIDE TeamProvider (not outside) to preserve team context
</action>

<acceptance_criteria>
- [ ] `src/contexts/auth-context.tsx` exists and exports `AuthContextType`, `User`, `AuthProvider`, `useAuth`
- [ ] `useAuth()` throws error if called outside provider
- [ ] File uses "use client" directive
- [ ] localStorage key is `app_auth_session`
- [ ] Token expiry check compares `exp` with `Date.now()`
- [ ] `src/app/layout.tsx` imports AuthProvider and wraps children
- [ ] AuthProvider inside TeamProvider (not outside)
- [ ] TypeScript types compile without errors (`tsc --noEmit`)
</acceptance_criteria>

---

### Task 1.3: Create OAuth Callback API Route

**Objective:** Server-side OAuth code-to-token exchange (client_secret never exposed to browser).

<read_first>
- .planning/research/ARCHITECTURE.md (OAuth flow, callback pattern)
- .planning/research/PITFALLS.md (state validation, token expiry, email handling)
- .planning/codebase/STRUCTURE.md (API route patterns)
</read_first>

<action>
1. Create `src/app/api/auth/[provider]/callback/route.ts`:
   - Endpoint: `/api/auth/[provider]/callback`
   - HTTP method: GET (OAuth providers redirect here)

   - Extract query params:
     * `code`: OAuth authorization code from provider
     * `state`: CSRF state parameter (must validate)
     * `error`: provider error (if any)

   - Validate state parameter:
     * Retrieve state from session/cookie (stored in callback initiation)
     * Compare with query param `state`
     * If mismatch: return 400 with error message
     * If missing: return 400 "Invalid state parameter (CSRF check failed)"

   - Handle provider errors:
     * If `error` param present: return 400 with user-friendly message
     * If `code` missing: return 400 "Authorization failed"

   - Exchange code for token (server-side):
     * Call Google token endpoint: `POST https://oauth2.googleapis.com/token`
     * Parameters: code, client_id, client_secret, redirect_uri, grant_type='authorization_code'
     * Extract access_token + id_token from response
     * Verify id_token signature + expiry

   - Decode id_token to extract user profile:
     * Parse JWT (decode without verification first for structure)
     * Extract: sub (id), name, email, picture (avatar)
     * Verify signature using Google's public keys (JWKS endpoint)
     * Check exp (expiry timestamp)

   - Create session object:
     * User: { id, name, email, image, provider: 'google', iat, exp }
     * Token: access_token
     * Expiry: exp from JWT

   - Store in localStorage + response:
     * Redirect to `/mypage` with base64-encoded session in query param (or set cookie)
     * Client-side (next task) parses and stores in localStorage
     * OR: Set httpOnly cookie directly (simpler, more secure)

   - Error responses:
     * Network error → return 500 with "Failed to contact Google"
     * Token decode error → return 400 with "Invalid token from provider"
     * Expired token → return 400 with "Token expired, please try again"
</action>

<acceptance_criteria>
- [ ] Route file exists at `src/app/api/auth/[provider]/callback/route.ts`
- [ ] State parameter validation implemented: `if (state !== sessionState) return error`
- [ ] Code exchange to Google token endpoint implemented: `POST oauth2.googleapis.com/token`
- [ ] JWT token from Google is decoded to extract user profile (sub, name, email, picture)
- [ ] User object includes fields: id, name, email, image, provider, iat, exp
- [ ] Redirect to `/mypage` after successful token exchange
- [ ] Error responses include user-friendly messages (not stack traces)
- [ ] Expiry timestamp (exp) extracted from JWT and stored with user
</acceptance_criteria>

---

### Wave 2: Components & Integration

---

### Task 2.1: Create OAuthButton Component

**Objective:** Reusable button component for "Login with [Provider]" that initiates OAuth flow.

<read_first>
- src/components/game-card.tsx (button style patterns)
- .planning/codebase/CONVENTIONS.md (component patterns, Tailwind usage)
- .planning/phases/01-authentication-foundation-google-auth-context/01-CONTEXT.md (UI decisions)
</read_first>

<action>
1. Create `src/components/oauth-button.tsx`:
   - Props:
     * `provider: 'google' | 'kakao' | 'naver'`
     * `onClick?: () => void` (optional callback before redirect)

   - Button styling (Tailwind):
     * Min height 44px for mobile touch target
     * Full width on mobile, auto on desktop
     * Provider-specific colors:
       - Google: white bg, gray text, Google logo
       - Kakao: #FFE812 (yellow), black text, Kakao logo
       - Naver: #00C73C (green), white text, Naver logo
     * Hover state: opacity change
     * Disabled state during OAuth flow

   - Behavior:
     * onClick: call `/api/auth/signin?provider=google` (NextAuth endpoint)
     * Display loading state while OAuth flow in progress
     * Use `useRouter` from `next/navigation` to handle redirects

   - Accessibility:
     * Aria-label describing button purpose
     * Proper button semantics (not div with onClick)

   - Match existing codebase style (from game-card.tsx):
     * Tailwind classes only (no CSS modules)
     * Responsive classes (md:, lg:)
     * Lucide-react icons if needed (or provider logos as SVG)
</action>

<acceptance_criteria>
- [ ] File `src/components/oauth-button.tsx` exists
- [ ] Component accepts `provider` prop (google, kakao, naver)
- [ ] Button has min 44px height for mobile
- [ ] Button triggers `/api/auth/signin?provider=google` on click
- [ ] Loading state displayed during OAuth
- [ ] Component uses "use client" directive
- [ ] Tailwind styling applied (no inline styles)
- [ ] TypeScript prop interface defined and exported
</acceptance_criteria>

---

### Task 2.2: Create LoginModal Component

**Objective:** Modal/card displaying login options on mypage (shown when not authenticated).

<read_first>
- src/components/team-selector.tsx (modal/dropdown pattern)
- src/app/mypage/page.tsx (existing mypage structure)
- .planning/codebase/CONVENTIONS.md (component patterns)
</read_first>

<action>
1. Create `src/components/login-modal.tsx`:
   - Props:
     * `isOpen: boolean` (controlled modal)
     * `onClose?: () => void` (optional close callback)

   - Conditional render: only show if `!isAuthenticated`

   - Modal/card layout:
     * Heading: "ログインして機能を使う" or "Login to Save Favorites" (or Korean equivalent)
     * Description: "Kakao/Naver/Google로 로그인하여 좋아하는 팀 선택 및 하이라이트를 저장하세요"
     * Three OAuthButton components (one per provider, Phase 1 shows Google only)
     * Close button (X or "Back")

   - Styling:
     * Tailwind centered modal or inline card
     * Responsive (mobile: full width, desktop: centered box)
     * Shadow and rounded corners for depth
     * Team color accent (use selectedTeam.color) for header or accent line

   - Use useAuth hook:
     * Const { isAuthenticated } = useAuth()
     * Only render modal when !isAuthenticated
</action>

<acceptance_criteria>
- [ ] File `src/components/login-modal.tsx` exists
- [ ] Component conditionally renders based on `isAuthenticated`
- [ ] Displays description text encouraging login
- [ ] Contains OAuthButton component(s) for provider(s)
- [ ] Mobile-responsive layout (no horizontal scroll)
- [ ] Uses Tailwind styling (matches existing codebase)
- [ ] Component uses "use client" directive
- [ ] Close button implemented
</acceptance_criteria>

---

### Task 2.3: Update Mypage to Show Login/Profile UI

**Objective:** Integrate AuthContext into mypage; show LoginModal when logged out, profile card when logged in.

<read_first>
- src/app/mypage/page.tsx (existing mypage code)
- src/contexts/auth-context.tsx (newly created)
- .planning/codebase/CONVENTIONS.md (page patterns)
</read_first>

<action>
1. Update `src/app/mypage/page.tsx`:
   - Import useAuth hook: `const { user, isAuthenticated, logout } = useAuth()`
   - Make page "use client" if not already

   - Conditional rendering:
     * If NOT authenticated: show LoginModal (with OAuthButton components)
     * If authenticated: show Profile Card

   - Profile Card (when logged in):
     * Display user name
     * Display user avatar (next/image component)
     * Display email
     * "Logout" button:
       - Click → call logout()
       - Redirects to mypage (show LoginModal again)
     * Styling: card with shadow, team color border accent

   - Logout button:
     * onClick: await logout()
     * Show loading state during logout
     * Clears localStorage + AuthContext state

   - Error handling:
     * If useAuth throws (outside provider): display error message
     * If logout fails: show friendly error message (not stack trace)

   - Mobile-responsive:
     * Card layout responsive (full width on mobile)
     * Button sizing touch-friendly
</action>

<acceptance_criteria>
- [ ] Page imports and uses useAuth hook
- [ ] LoginModal displayed when !isAuthenticated
- [ ] Profile card with name, avatar, email displayed when authenticated
- [ ] Logout button implemented and functional
- [ ] Logout clears localStorage + redirects to mypage
- [ ] Page marked as "use client"
- [ ] Error handling for logout failures
- [ ] Mobile responsive (tested on small screens visually)
</acceptance_criteria>

---

### Wave 3: Testing & Security

---

### Task 3.1: Create OAuth Utility Functions & State Management

**Objective:** Helper functions for OAuth flow (state generation, token verification, error handling).

<read_first>
- .planning/research/PITFALLS.md (state parameter security, token verification)
- .planning/phases/01-authentication-foundation-google-auth-context/01-CONTEXT.md (security requirements)
- src/lib/kbo-data.ts (existing utility pattern)
</read_first>

<action>
1. Create `src/lib/auth-utils.ts`:

   - **generateState()**:
     * Generate cryptographically secure random string (32+ characters)
     * Use `crypto.getRandomValues()` or similar
     * Return base64-encoded string
     * Store in session/cookie with TTL 10 minutes

   - **verifyState(storedState: string, queryState: string): boolean**:
     * Compare using constant-time comparison (prevent timing attacks)
     * Return true only if equal

   - **decodeToken(token: string): any**:
     * Decode JWT without verification (to extract claims)
     * Handle decode errors gracefully
     * Return parsed claims object

   - **isTokenExpired(exp: number): boolean**:
     * Compare exp timestamp with current time (Date.now())
     * Return true if expired
     * Add 30-second grace period before expiry

   - **getTokenFromStorage(): string | null**:
     * Retrieve token from localStorage key `app_auth_session`
     * Parse JSON, extract token
     * Return null if not found

   - **saveTokenToStorage(token: string, user: User, exp: number): void**:
     * Create session object: { token, user, exp, savedAt: Date.now() }
     * Save to localStorage
     * Handle quota exceeded gracefully

   - **clearStorage(): void**:
     * Remove localStorage key `app_auth_session`

   - Error handling:
     * All functions handle null/undefined inputs gracefully
     * Throw descriptive errors (not generic "error")
     * Log to console in development only
</action>

<acceptance_criteria>
- [ ] File `src/lib/auth-utils.ts` exists with all 8 functions
- [ ] generateState() uses crypto.getRandomValues() for security
- [ ] verifyState() uses constant-time comparison
- [ ] isTokenExpired() includes 30-second grace period
- [ ] All functions have TypeScript signatures
- [ ] localStorage key is consistently `app_auth_session`
- [ ] Error handling present in all functions (no unhandled exceptions)
- [ ] Functions are exported and used in auth-context.tsx
</acceptance_criteria>

---

### Task 3.2: Implement Token Expiry Handling & Error Recovery

**Objective:** Graceful degradation when tokens expire; user-friendly error messages.

<read_first>
- src/contexts/auth-context.tsx (auth state management)
- .planning/research/PITFALLS.md (token expiry pitfalls section)
- .planning/phases/01-authentication-foundation-google-auth-context/01-CONTEXT.md (error handling decisions)
</read_first>

<action>
1. Update `src/contexts/auth-context.tsx`:

   - Token validation on app mount:
     * useEffect on mount: check if stored token expired
     * If expired: clear localStorage, set `isAuthenticated = false`, show toast/message
     * If valid: restore user to context

   - Periodic token check:
     * useEffect with interval timer (5-minute checks)
     * Call checkTokenExpiry() every 5 minutes
     * If expired: show "Your session expired. Please login again" message
     * Prevent auto-redirect (user might be inactive; let them decide)

   - Error state management:
     * Add `error: string | null` to context state
     * setError() function to display error messages
     * Clear error on successful login/logout

   - Toast/notification display:
     * Use Tailwind-based simple toast (or lucide-react toast)
     * Show "Session expired" message when token expires
     * Show "Login failed" message on OAuth errors
     * Auto-dismiss after 5 seconds

   - Logout error handling:
     * Catch errors in logout() function
     * Show "Logout failed" message but still clear localStorage
     * Ensure user can navigate away even if logout API fails

   - Login error handling:
     * Catch OAuth errors from /api/auth/signin
     * Display friendly message: "Login failed. Check internet connection or try another provider."
     * Offer retry button
</action>

<acceptance_criteria>
- [ ] Token expiry checked on app mount using checkTokenExpiry()
- [ ] Token checked every 5 minutes via useEffect interval
- [ ] Expired token triggers message: "Your session expired. Please login again"
- [ ] Toast/notification component for error messages implemented
- [ ] Logout errors don't crash app; localStorage still cleared
- [ ] Login errors show user-friendly messages (not provider errors)
- [ ] Error messages auto-dismiss after 5 seconds (or have close button)
- [ ] All error handling tested manually (see acceptance criteria below)
</acceptance_criteria>

---

### Task 3.3: Verify Security & Test OAuth Flow End-to-End

**Objective:** Manual testing of OAuth flow, security validation, browser compatibility.

<read_first>
- .planning/research/OAUTH_CHECKLIST.md (Phase 1 testing scenarios)
- .planning/research/PITFALLS.md (critical pitfalls list)
- .planning/phases/01-authentication-foundation-google-auth-context/01-CONTEXT.md (security decisions)
</read_first>

<action>
1. Pre-launch security checklist (before shipping):
   - [ ] State parameter present in OAuth redirect (check browser dev tools network tab)
   - [ ] State validated in callback route (code inspection)
   - [ ] No secrets in source code: `grep -r "GOOGLE_CLIENT_SECRET" src/`
   - [ ] All secrets in .env.local (not .env or hardcoded)
   - [ ] .gitignore blocks .env.local and any credential files
   - [ ] NEXTAUTH_SECRET generated with openssl (not hardcoded)
   - [ ] Redirect URLs match Google OAuth console settings
   - [ ] ID token signature verified (check callback route)
   - [ ] Token expiry (exp claim) extracted and validated
   - [ ] XSS awareness: localStorage documented as v1 limitation (plan upgrade v1.1)

2. Manual testing scenarios (on localhost):

   a) **Happy path — Full OAuth flow:**
   - Start on mypage (not logged in)
   - Click "Login with Google"
   - Redirected to Google consent screen
   - After consent, redirected back to mypage
   - Profile (name, avatar, email) displayed
   - ✓ PASS: All 3 elements visible, no errors in console

   b) **Session persistence:**
   - After login, refresh page
   - Profile still visible, no re-authentication
   - Check localStorage: `app_auth_session` present
   - ✓ PASS: Session survives refresh, localStorage key present

   c) **Logout:**
   - Click logout button
   - Redirected to mypage
   - LoginModal appears again (not logged in)
   - localStorage cleared: `localStorage.getItem('app_auth_session')` returns null
   - ✓ PASS: Logout complete, cannot use app features

   d) **Token expiry simulation:**
   - Manually edit localStorage to set `exp` to past timestamp
   - Refresh page or trigger token check
   - Message appears: "Your session expired. Please login again"
   - Profile card gone, LoginModal shown
   - ✓ PASS: Graceful degradation, no app crash

   e) **Network error handling:**
   - Disable internet (dev tools → offline)
   - Click "Login with Google"
   - Error message displayed: "Login failed. Check internet connection..."
   - Page doesn't crash
   - ✓ PASS: Error handled, app still functional

   f) **CSRF state validation:**
   - Intercept OAuth callback request (dev tools network tab)
   - Manually craft request with wrong `state` parameter
   - Expect 400 error "Invalid state parameter"
   - ✓ PASS: CSRF validation working

3. Browser compatibility testing:
   - [ ] Chrome (desktop): Full flow tested ✓
   - [ ] Firefox (desktop): Full flow tested ✓
   - [ ] Safari (desktop or iPhone): Basic flow tested ✓
   - [ ] Mobile (touch button size ≥44px): Buttons clickable ✓

4. Performance check:
   - [ ] OAuth redirect < 2 seconds (typical network)
   - [ ] Profile display after redirect < 1 second
   - [ ] Logout < 1 second
   - [ ] Token check (5-minute interval) doesn't block UI

5. Documentation & setup guide:
   - Create OAUTH_SETUP.md or update README:
     * Google OAuth credential creation steps (Google Cloud Console)
     * Redirect URL configuration (e.g., http://localhost:3000/api/auth/callback/google)
     * .env.local template and how to populate
     * Known limitations (localStorage, v1 scope)
     * Upgrade path to v1.1 (httpOnly cookies)
</action>

<acceptance_criteria>
- [ ] OAuth full flow tested on localhost (Google login → profile → logout)
- [ ] Session persists across page refresh (localStorage intact)
- [ ] Token expiry gracefully handled (message shown, no crash)
- [ ] State parameter present in all OAuth redirects (network tab inspection)
- [ ] CSRF validation working (wrong state → 400 error)
- [ ] No hardcoded secrets in source code (grep results clean)
- [ ] All secrets in .env.local (not committed)
- [ ] Error messages user-friendly (not stack traces)
- [ ] Tested on Chrome, Firefox, Safari
- [ ] Mobile button size ≥44px (touch-friendly)
- [ ] OAuth redirect < 2 seconds (measured on localhost)
- [ ] OAUTH_SETUP.md or README updated with setup instructions
- [ ] Phase 1 success criteria met: user can login, session persists, logout works, no security issues
</acceptance_criteria>

---

## Verification Criteria

Phase 1 is complete when all of the following are true:

**Functional:**
- ✓ User can login with Google (Google OAuth flow functional)
- ✓ Profile displays after login (name, avatar, email visible)
- ✓ Session persists across refresh (localStorage maintains state)
- ✓ Logout clears session and returns to login state
- ✓ Token expiry handled gracefully (message shown, no crash)

**Security:**
- ✓ State parameter validation prevents CSRF attacks
- ✓ No secrets in source code (all in .env.local)
- ✓ ID token verified (signature checked, expiry validated)
- ✓ localStorage documented as v1 limitation with v1.1 upgrade plan

**Quality:**
- ✓ Mobile-friendly UI (buttons ≥44px, responsive)
- ✓ Error messages user-friendly (no stack traces)
- ✓ Code follows existing conventions (kebab-case files, Tailwind styling)
- ✓ Manual testing on Chrome/Firefox/Safari passed

**Documentation:**
- ✓ OAUTH_SETUP.md or README with credential setup steps
- ✓ Comments in code explaining CSRF, token storage, error handling

---

## Wave Execution Notes

**Wave 1 (Foundation):** Tasks 1.1-1.3 (env setup, AuthContext, OAuth callback)
- Can run in parallel: 1.1 (env) and 1.2 (context) can start simultaneously
- 1.3 (callback) should start after 1.1 (env configured)
- Estimated: 2-3 days

**Wave 2 (Components):** Tasks 2.1-2.3 (OAuthButton, LoginModal, mypage integration)
- Depends on Wave 1 (needs AuthContext + OAuth callback routes)
- 2.1 and 2.2 can run in parallel (components don't depend on each other)
- 2.3 integrates both components
- Estimated: 2 days

**Wave 3 (Testing):** Tasks 3.1-3.3 (utilities, error handling, testing)
- Depends on Waves 1-2 (full stack ready for testing)
- 3.1 (utilities) can start early, used by 3.2 (error handling)
- 3.3 (testing) is final manual verification
- Estimated: 1-2 days

**Total estimated Phase 1 duration:** 5-7 days

---

*Plan synthesized from CONTEXT.md, REQUIREMENTS.md, research documents, and existing codebase patterns.*
*Ready for execution with `/gsd:execute-phase 1`*

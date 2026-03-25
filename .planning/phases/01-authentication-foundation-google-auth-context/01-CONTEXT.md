# Phase 1: Authentication Foundation (Google + Auth Context) - Context

**Gathered:** 2025-03-25
**Status:** Ready for planning
**Source:** /gsd:new-project questioning + domain research synthesis

---

<domain>
## Phase Boundary

Phase 1 delivers foundational OAuth infrastructure with Google as the primary provider. Success means:

1. **User can login with Google** — OAuth flow from mypage login button → Google → callback → user profile display
2. **Session persists across refresh** — localStorage maintains login state; reload page shows logged-in user
3. **Clean logout** — Logout clears all tokens and session state
4. **Secure OAuth implementation** — CSRF state parameter validation, token expiry handling, no hardcoded secrets
5. **Graceful error handling** — Network failures, invalid tokens, provider errors show friendly messages (no crashes)

This phase establishes OAuth patterns for Kakao (Phase 2) and Naver (Phase 3).

</domain>

<decisions>
## Implementation Decisions

### Stack & Libraries
- **NextAuth.js 5.x** — Industry standard for Next.js OAuth; handles CSRF, token refresh, session management automatically
- **No custom OAuth logic** — NextAuth.js eliminates reinventing OAuth compliance
- **React Context for non-auth state** — AuthContext manages login state; separate from existing TeamContext (team selection)
- **localStorage for v1** — Sessions stored in localStorage (acceptable security profile for v1 with documented upgrade path to httpOnly cookies v1.1)
- **No email/password** — OAuth only; no password storage, reset, or recovery flows

### Architecture
- **API route for OAuth callback** — `/api/auth/[provider]/callback` handles OAuth code-to-token exchange server-side (critical: client_secret never exposed to browser)
- **useAuth hook** — Custom hook exposes login state, user profile, logout function to components
- **OAuthButton component** — Reusable "Login with Google" button with provider parameter
- **LoginModal component** — Modal or dedicated UI on mypage showing login buttons when unauthenticated
- **JWT strategy** — Tokens stored as JWT in localStorage; decoded on client to extract user profile (name, email, avatar)
- **Data flow:** OAuth provider → API callback (server-side token exchange) → redirect back with token → AuthContext login → localStorage persist → restored on app mount

### Session Management (v1)
- **Access token stored in localStorage** — Typically JWT with 1-hour expiry
- **Token refresh approach** — On token expiry, graceful degradation: show "session expired" message, require re-login (v1 acceptable; v1.1 adds auto-refresh)
- **Logout** — Clear token from localStorage, clear AuthContext state
- **Auto-restore on mount** — App startup checks localStorage for valid token; if found, restore session automatically

### UI/UX
- **Login UI on mypage only** — No navbar login button (user preference for clean navbar)
- **Profile card when logged in** — Shows name, avatar, logout button on mypage
- **Login buttons when logged out** — "Login with Google" button (Phase 1)
- **Error messages** — User-friendly (e.g., "Login failed: Please check your internet connection" not "JWT decode error")
- **Mobile-friendly** — Buttons ≥44px, responsive layout (Phase 1 focuses on desktop; Phase 2 adds mobile polish)

### Security
- **CSRF state parameter** — Generated cryptographically, validated in OAuth callback (Phase 1 must implement)
- **No secrets in source** — All OAuth credentials in `.env.local` (not committed); NEXTAUTH_SECRET generated with `openssl rand -base64 32`
- **ID token verification** — NextAuth.js handles; verify JWT signature before trusting claims
- **Redirect URL validation** — localhost, staging, production each registered separately with Google OAuth console (critical: URL mismatch breaks login)
- **XSS awareness** — localStorage exposed to XSS (documented risk for v1); upgrade to httpOnly cookies + API proxy in v1.1

### Account Linking Foundation
- Phase 1 single-provider approach (Google only); Phase 2 adds account linking framework (same email = one account across Google + Kakao)
- Store email on user object for Phase 2 deduplication

### Error Handling
- **Network errors** — Graceful fallback (show message, offer retry without page reload)
- **Invalid OAuth code** — Callback handler validates code parameter; reject if missing or invalid
- **Token expired** — On client-side token check, if expired show "session expired" message (don't crash app)
- **Provider quota exceeded** — Rare; document in runbook + alert if happens
- **Misconfigured redirect URL** — Login fails silently at provider end; mitigated by early testing in provider consoles

### Testing & Validation
- **Manual OAuth flow** — Complete end-to-end test before Phase 2 (Google console → localhost redirect → profile display)
- **Token expiry simulation** — Manually set localStorage token to past expiry, verify graceful handling
- **Network error testing** — Disable internet, attempt login, verify friendly error message
- **Browser compatibility** — Test on Chrome, Firefox, Safari (v1; Edge added Phase 3)
- **Mobile testing** — Basic responsive layout check (Phase 2 adds full mobile polish)

### Deferred to Phase 2+
- Kakao OAuth (Phase 2; email scope complexity deferred)
- Naver OAuth (Phase 3; 20-hour token strategy deferred)
- Account linking UI (Phase 2)
- Multi-provider logout sync (Phase 2)
- Auto-refresh tokens (v1.1)
- Email verification (v1.1)
- Push notifications (v2)

### Claude's Discretion
- Exact component file structure (where to place OAuthButton, AuthContext, etc.)
- Error message wording and UI styling (follow existing Tailwind patterns)
- localStorage key naming convention (e.g., `app_user_session`)
- Token expiry grace period (e.g., refresh token 5 minutes before expiry vs force re-auth)
- Callback redirect logic (stay on mypage vs jump to home)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase & Project Scope
- `.planning/ROADMAP.md` — Phase 1 goal, deliverables, 5-7 day estimate
- `.planning/REQUIREMENTS.md` — FR-AUTH-001 (Google OAuth), FR-PERSIST-001, FR-SECURITY-001/002, FR-UI-001
- `.planning/PROJECT.md` — Core value, constraints, tech stack rationale

### Technical Reference
- `.planning/research/STACK.md` — NextAuth.js 5.x recommendation, JWT strategy, environment setup
- `.planning/research/ARCHITECTURE.md` — OAuth flow design, API route patterns, Context integration
- `.planning/research/PITFALLS.md` — 16 OAuth pitfalls (critical: state CSRF, redirect URL mismatch, token expiry)
- `.planning/research/OAUTH_CHECKLIST.md` — Phase 1 actionable checklist, testing scenarios, success criteria

### Existing Codebase
- `.planning/codebase/ARCHITECTURE.md` — Current monolithic Next.js structure, routing, Context usage
- `.planning/codebase/CONVENTIONS.md` — Naming (kebab-case files, PascalCase components), import patterns, Tailwind styling
- `.planning/codebase/STACK.md` — Current tech (Next.js 15 canary, React 19, TypeScript 5, Tailwind v4)
- `src/contexts/team-context.tsx` — Existing Context pattern (TeamContext, provider, useTeam hook) to replicate for AuthContext

### External Docs
- NextAuth.js 5.x docs: https://next-auth.js.org/ (OAuth flow, custom providers, JWT strategy)
- Google OAuth 2.0: https://developers.google.com/identity/protocols/oauth2
- OWASP: OAuth 2.0 security best practices

</canonical_refs>

<specifics>
## Specific Ideas

### File Structure
- **`src/contexts/auth-context.tsx`** — AuthContext, AuthProvider, useAuth hook (mirror team-context pattern)
- **`src/components/oauth-button.tsx`** — Reusable button component for "Login with [provider]"
- **`src/components/login-modal.tsx`** — Modal or card showing login options on mypage
- **`src/app/api/auth/[provider]/callback/route.ts`** — OAuth callback handler
- **`src/lib/auth-utils.ts`** — Helper functions (generateState, exchangeCodeForToken, fetchUserProfile)
- **`.env.local`** — NEXTAUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET (not committed)

### User Profile Object
```typescript
interface User {
  id: string
  name: string | null
  email: string | null
  image: string | null  // avatar URL
  provider: 'google' | 'kakao' | 'naver'  // provider hint for Phase 2
  iat: number  // issued at timestamp
  exp: number  // expiry timestamp
}
```

### AuthContext Shape
```typescript
interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (provider: string) => void
  logout: () => void
  checkTokenExpiry: () => boolean
}
```

### OAuth State Management
- **Stateless tokens** (JWT): Encode user profile + expiry in token, decode on client
- **No session database** (v1): All data in token + localStorage
- **Cross-tab logout** (Phase 1.1): BroadcastChannel API for logout sync across browser tabs

### Critical Implementation Details
1. **CSRF state:** Must be random (not sequential), cryptographically secure, validated in callback
2. **Token expiry check:** On every component render or at least on app mount
3. **Secure callback:** Client_secret only used server-side (API route); never exposed to browser
4. **Redirect URL:** Test in Google OAuth console before deployment; must match exactly (including protocol + port)
5. **Error recovery:** Failed login shouldn't break app; show message, allow retry

</specifics>

<deferred>
## Deferred Ideas

**Phase 2:**
- Kakao OAuth (requires email scope + custom provider configuration)
- Account linking (deduplication by email)
- Highlight favorites (login-gated feature)

**Phase 3:**
- Naver OAuth (different token strategy: 20-hour lifetime, no refresh tokens)
- Multi-provider logout sync

**v1.1:**
- httpOnly cookies + API proxy (replaces localStorage for security)
- Auto-token refresh (instead of forcing re-login on expiry)
- Email verification
- Session invalidation ("logout everywhere")

**v2:**
- Push notifications
- Two-factor authentication
- Player favorites (requires player database)
- Social features (sharing, commenting)

</deferred>

---

*Phase 1 Context synthesized from project questioning, domain research, and ROADMAP/REQUIREMENTS.*
*Ready for detailed planning task breakdown.*

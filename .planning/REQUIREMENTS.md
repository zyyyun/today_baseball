# Requirements

**Generated:** 2025-03-25
**Source:** /gsd:new-project research synthesis
**Status:** Ready for roadmap generation

---

## Functional Requirements

### FR-AUTH-001: Social Login (Google)
- User can click "Login with Google" button on mypage
- OAuth callback handler exchanges code for token
- User profile (name, email, avatar) displayed on mypage
- Logout button clears session
- **Acceptance:** OAuth flow completes without errors; user sees profile name after login

### FR-AUTH-002: Social Login (Kakao)
- User can click "Login with Kakao" button on mypage
- OAuth flow handles Kakao-specific email scope requirement
- User profile synchronized with login state
- Account linking: same email across providers maps to single account (prevent duplicates)
- **Acceptance:** Kakao OAuth completes; email extracted correctly; multiple logins with same email map to same account

### FR-AUTH-003: Social Login (Naver)
- User can click "Login with Naver" button on mypage
- OAuth flow handles Naver's 20-hour token lifetime (no refresh tokens)
- User re-authenticates seamlessly when token expires
- **Acceptance:** Naver OAuth completes; token expiry handled gracefully

### FR-PERSIST-001: User Profile Persistence
- After login, user profile (name, avatar) persists across app refreshes
- User session stored in localStorage (v1)
- On app mount, auto-restore session if valid token exists
- **Acceptance:** Refresh page → profile still visible; logout → profile gone

### FR-PERSIST-002: Team Selection Sync to Auth
- After login, user's favorite team selection persists with account
- Team color theme follows selected team
- localStorage maintains both logged-out and logged-in team selection
- **Acceptance:** User logged out has team selection; user logged in has team selection; survives refresh

### FR-FAV-001: Highlight Favorites (Login Gated)
- Logged-in users can mark highlights as "favorite" or "watched"
- Favorite list stored in localStorage (v1)
- Non-logged-in users see "Login to save favorites" message
- **Acceptance:** Logged-in user marks favorite → badge shows; refresh → badge persists; non-logged-in see gate

### FR-UI-001: Login/Logout UI on Mypage
- Mypage displays:
  - Login buttons (Google, Kakao, Naver) when logged out
  - Profile card (name, avatar, logout button) when logged in
- Clean, mobile-friendly button layout
- Error messages displayed if OAuth fails
- **Acceptance:** Mypage UI matches design spec; all buttons functional; errors readable

### FR-SECURITY-001: State Parameter Validation
- All OAuth flows include cryptographically secure state parameter
- State validated in callback (CSRF protection)
- Invalid state → error message (never silently ignore)
- **Acceptance:** State parameter present in all provider redirects; validation code present

### FR-SECURITY-002: Token Expiry Handling
- When JWT token expires, graceful degradation (show "session expired" message)
- Logout clears all tokens
- User can re-login without data loss
- **Acceptance:** Token expiry doesn't cause app crash; logout removes session; re-login works

---

## Non-Functional Requirements

### NFR-SECURITY-001: No Hardcoded Secrets
- All OAuth credentials in `.env.local` (not committed)
- NEXTAUTH_SECRET generated with `openssl rand -base64 32`
- No API keys, client secrets, or tokens in source code
- **Verification:** .gitignore blocks .env.local; secrets audit passes

### NFR-SECURITY-002: Password-Free Auth
- No email/password authentication (OAuth only)
- No password storage, password reset, or password recovery flows
- Reduces attack surface, eliminates password breach liability
- **Verification:** No password-related code in codebase

### NFR-PERF-001: Fast Auth Flow
- OAuth redirect and callback < 3 seconds (typical network)
- No blocking operations on auth path
- Profile display instant after redirect
- **Verification:** OAuth flow timed; localStorage persist < 100ms

### NFR-COMPAT-001: Mobile-Friendly Auth UI
- OAuth buttons and profile card responsive on mobile (< 768px)
- Touch-friendly button size (≥ 44px)
- Portrait/landscape orientation supported
- **Verification:** UI tested on mobile devices; no horizontal scroll

### NFR-COMPAT-002: Browser Session Persistence
- Works in private/incognito mode (localStorage available)
- Works in all modern browsers (Chrome, Firefox, Safari, Edge)
- Cross-domain OAuth redirects work (mypage → provider → mypage)
- **Verification:** Manual testing on target browsers; redirect flow logged

### NFR-RELIABILITY-001: Graceful Offline Behavior
- App doesn't crash if OAuth request fails (network error)
- User can retry OAuth login without refreshing page
- Error message guides user (e.g., "Check internet connection")
- **Verification:** Network errors handled; retry mechanism present; errors logged

---

## Domain Constraints

### CONSTRAINT-TIMELINE: v1.0 Scope
- OAuth v1.0 ships with Google + Kakao + Naver
- localStorage for persistence (no backend database)
- No push notifications, no email verification, no account linking UI
- **Rationale:** Fast MVP launch; backend sync planned for v1.1

### CONSTRAINT-STORAGE: localStorage Only
- v1.0 data persists client-side only
- User loses session on device switch (acceptable for v1)
- v1.1 will add backend sync via Firestore or custom API
- **Rationale:** Reduces backend complexity for MVP

### CONSTRAINT-OAUTH-PROVIDERS: Three Providers
- Google (international, highest reach)
- Kakao (Korean market dominance, 40% market share)
- Naver (Korean market dominance, 35% market share)
- **Rationale:** Google covers non-Korean users; Kakao + Naver essential for Korean audience

### CONSTRAINT-UI-LOCATION: Mypage Only
- Login UI confined to mypage (no navbar login button)
- Other pages show features as available; non-logged-in users see gates
- Keeps navbar clean, reduces friction for browsing
- **Rationale:** User preference; simplifies component lifecycle

---

## Table Stakes (Must Have v1.0)

| Feature | Why | Risk if Missing |
|---------|-----|-----------------|
| Google OAuth | Reach beyond Korea | App unusable for international audience |
| Kakao OAuth | 40% of Korean market | Alienates largest Korean user segment |
| Naver OAuth | 35% of Korean market | Alienates second-largest Korean segment |
| Token expiry handling | Prevents random logouts | Users frustrated, trust damaged |
| State validation | CSRF protection | Security vulnerability, account hijacking |
| Logout | Session cleanup | Users can't switch accounts without browser restart |

---

## Differentiators (v1.1+)

| Feature | Why | Deferral |
|---------|-----|----------|
| Email verification | Prevent fake accounts | Low risk; v1 trusts provider verification |
| Multi-team following | Engage fans with 2+ teams | Complex; Phase 2 after auth stable |
| Game reminders | Time-sensitive alerts | Requires backend; deferred to v1.1 |
| Account linking UI | Same account across providers | Edge case; most users use one provider |
| Cloud persistence | Cross-device sync | Backend required; v1.1 with Firestore |

---

## Out of Scope (v1.0)

| Feature | Why |
|---------|-----|
| Email/password auth | OAuth only; no password management |
| Two-factor auth | Complex; not required for fan app |
| Account deletion | Legal/data retention implications; defer to v1.1 |
| SAML enterprise auth | Target is individual fans, not enterprises |
| Sign-up with email | OAuth sign-up only; no registration forms |

---

## Acceptance Criteria (Done Definition)

Phase 1 is complete when:

- [ ] All 3 providers (Google, Kakao, Naver) have working OAuth flows
- [ ] User can login, see profile, logout without errors
- [ ] Profile persists across refresh (localStorage intact)
- [ ] Token expiry handled gracefully (no crashes)
- [ ] State parameter validation prevents CSRF
- [ ] Mypage UI displays correctly on mobile
- [ ] All credentials in .env.local (none in source)
- [ ] OAuth setup documented (redirect URLs, scopes)
- [ ] Manual testing confirms full flow on all providers
- [ ] Security checklist passed (OWASP basics)

---

*Document reflects research synthesis from domain ecosystem research.*

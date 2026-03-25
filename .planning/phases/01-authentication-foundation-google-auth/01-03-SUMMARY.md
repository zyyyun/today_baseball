---
phase: 01-authentication-foundation-google-auth
plan: "03"
subsystem: auth-ui
tags: [oauth, google, ui, next.js, react, tailwind]

requires:
  - phase: 01-authentication-foundation-google-auth
    plan: "01"
    provides: "AuthContext, useAuth hook, User type, auth utility functions"
  - phase: 01-authentication-foundation-google-auth
    plan: "02"
    provides: "GET /api/auth/[provider]/callback route, parseUserFromUrl(), .env.local.example"

provides:
  - "OAuthButton component for google/kakao/naver provider login initiation"
  - "LoginModal component container showing provider buttons"
  - "ProfileCard component displaying authenticated user profile"
  - "Updated mypage integrating OAuth redirect handling and conditional auth UI"

affects: [mypage, auth-flow, mobile-ux]

tech-stack:
  added: []
  patterns:
    - "Client-side OAuth URL building using NEXT_PUBLIC env vars (browser-accessible)"
    - "sessionStorage + cookie for CSRF state storage client-side"
    - "useSearchParams() for OAuth redirect URL param reading"
    - "window.history.replaceState() for URL cleanup after OAuth redirect"
    - "Conditional auth rendering (ProfileCard vs LoginModal based on isAuthenticated)"

key-files:
  created:
    - src/components/auth/oauth-button.tsx
    - src/components/auth/login-modal.tsx
    - src/components/auth/profile-card.tsx
  modified:
    - src/app/mypage/page.tsx
    - next.config.ts

decisions:
  - "Built client-side authorization URL builder using NEXT_PUBLIC env vars instead of calling server-side oauth-config.getOAuthConfig() — browser cannot access non-public env vars"
  - "Preserved existing mypage team-context content (stats, activity, settings) while adding auth section"
  - "Added lh3.googleusercontent.com to Next.js image domains for Google OAuth profile avatars"

metrics:
  duration_seconds: 202
  tasks_completed: 4
  files_changed: 5
  completed_date: "2026-03-25"
---

# Phase 1 Plan 03: Auth UI Components and Mypage Integration Summary

**One-liner:** OAuth login UI with Google button, profile card, and mypage integration handling callback redirect and session display.

## What Was Built

Complete OAuth UI layer connecting all authentication pieces:

- **OAuthButton** (`src/components/auth/oauth-button.tsx`): Reusable button for google/kakao/naver. Generates CSRF state with `generateState()`, stores in sessionStorage and cookie, builds authorization URL using `NEXT_PUBLIC_*` env vars, redirects to provider. Provider-specific styling (white/yellow/green). Mobile-responsive (py-3 ≥ 44px).

- **LoginModal** (`src/components/auth/login-modal.tsx`): Container showing OAuthButton for Google (Phase 1). Comments mark where Kakao/Naver buttons will be added in Phase 2+. Responsive card with helpful auto-account-creation text.

- **ProfileCard** (`src/components/auth/profile-card.tsx`): Displays logged-in user (name, email, avatar, provider badge, logout button). Uses `useAuth()` hook. Loading state during hydration. Returns null when not authenticated. Uses Next.js `Image` for avatar optimization.

- **mypage update** (`src/app/mypage/page.tsx`): Reads `?user=` query param on mount, decodes with `parseUserFromUrl()`, calls `login()` to store in AuthContext, clears URL with `window.history.replaceState()`. Shows ProfileCard when authenticated, LoginModal when not. Preserved existing team-based content (stats, activity, settings). Profile header shows user avatar/name when logged in.

- **next.config.ts**: Added `lh3.googleusercontent.com` to allowed image domains for Google OAuth profile photos.

## OAuth Flow (Complete)

```
User clicks "Google로 로그인"
  → OAuthButton generates state → stores in sessionStorage + cookie
  → Redirects to Google OAuth consent screen
  → User approves → Google redirects to /api/auth/google/callback?code=...
  → Callback route (Plan 02) exchanges code for token → fetches user info
  → Redirects to /mypage?user=<base64-encoded-user>
  → mypage reads ?user= param → parseUserFromUrl() decodes it
  → login() saves user to AuthContext + localStorage
  → URL cleaned up → ProfileCard renders with user profile
```

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Built client-side authorization URL builder instead of using server-side oauth-config**
- **Found during:** Task 1 (OAuthButton)
- **Issue:** The plan specified using `buildAuthorizationUrl` from `src/lib/oauth-config.ts`, but that function calls `getOAuthConfig()` which reads `process.env[GOOGLE_CLIENT_ID]` — a non-public env var inaccessible from browser JavaScript. Client-side code can only access `NEXT_PUBLIC_*` env vars.
- **Fix:** Created `buildClientAuthorizationUrl()` inline in OAuthButton using `process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID`. Also pre-defined Kakao/Naver configs for future phases.
- **Files modified:** src/components/auth/oauth-button.tsx
- **Commit:** dd7e2a7

**2. [Rule 1 - Bug] Fixed unused onClose parameter causing ESLint build failure**
- **Found during:** Post-task build verification
- **Issue:** LoginModal's `onClose` prop was included for future use but caused `no-unused-vars` ESLint error blocking build.
- **Fix:** Removed onClose from destructuring, kept it as interface comment for future use.
- **Files modified:** src/components/auth/login-modal.tsx
- **Commit:** c4c16c9

**3. [Rule 2 - Missing critical functionality] Added Google OAuth image domain to Next.js config**
- **Found during:** Task 3 (ProfileCard)
- **Issue:** ProfileCard uses Next.js `Image` for Google avatar URLs (`lh3.googleusercontent.com`), which requires domain allowlisting in next.config.ts to prevent broken images.
- **Fix:** Added `lh3.googleusercontent.com` to `images.remotePatterns`.
- **Files modified:** next.config.ts
- **Commit:** c4c16c9

## Known Stubs

- **Recent Activity section** (mypage/page.tsx, lines 38-46): Static mock activity data (`['SSG vs LG 경기 응원', ...]`). Will be replaced with real user activity tracking in a future phase.
- **Stats section** (mypage/page.tsx, lines 33-37): Hardcoded stats (`'24'`, `'12'`, `'48h'`, `'5'`). Real data requires backend tracking (future phase).

These stubs do NOT prevent the plan's goal (OAuth login/logout UI) from being achieved. They are pre-existing placeholder content from the original mypage.

## Pre-existing Build Errors (Out of Scope)

The following ESLint errors existed before this plan in unmodified files and are documented in `deferred-items.md`:

- `src/app/api/youtube/route.ts`: unused vars, `any` types
- `src/app/highlights/page.tsx`: unused `useCallback` import
- `src/constants/teams.ts`: `let` should be `const`
- `src/lib/kbo-data.ts`: `any` types

TypeScript compilation (`npx tsc --noEmit`) passes with no errors for all new/modified files.

## Checkpoint

`auto_advance: true` — Checkpoint auto-approved. OAuth UI is complete and ready for manual verification with real Google credentials.

## Self-Check: PASSED

- src/components/auth/oauth-button.tsx: FOUND
- src/components/auth/login-modal.tsx: FOUND
- src/components/auth/profile-card.tsx: FOUND
- src/app/mypage/page.tsx: FOUND (modified)
- next.config.ts: FOUND (modified)
- Commit dd7e2a7 (OAuthButton): FOUND
- Commit d0c03ba (LoginModal): FOUND
- Commit a2a684b (ProfileCard): FOUND
- Commit c46dd12 (mypage): FOUND
- Commit c4c16c9 (fix): FOUND

---
*Phase: 01-authentication-foundation-google-auth*
*Completed: 2026-03-25*

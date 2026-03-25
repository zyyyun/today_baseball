---
phase: 01-authentication-foundation-google-auth
plan: "02"
subsystem: auth
tags: [oauth, google, next.js, api-route, csrf]

requires:
  - phase: 01-authentication-foundation-google-auth
    plan: "01"
    provides: "User interface and AuthContextType types in src/types/index.ts"

provides:
  - "GET /api/auth/[provider]/callback route that exchanges OAuth code for tokens"
  - "getOAuthConfig() function for Google provider configuration"
  - "buildAuthorizationUrl() helper for frontend use"
  - ".env.local.example template with setup instructions"

affects: [01-03, 01-04, frontend-auth-context, oauth-login-page]

tech-stack:
  added: []
  patterns:
    - "Dynamic OAuth provider routing via Next.js [provider] route parameter"
    - "State parameter stored in httpOnly cookie for CSRF protection"
    - "AbortController with setTimeout for network timeouts (10s)"
    - "Base64 encoding of user object in redirect URL"
    - "Centralized provider config via getOAuthConfig() function"

key-files:
  created:
    - src/lib/oauth-config.ts
    - src/app/api/auth/[provider]/callback/route.ts
    - .env.local.example
  modified:
    - src/types/index.ts
    - .gitignore

key-decisions:
  - "State validated against httpOnly cookie (not sessionStorage) - server-side validation more secure"
  - "User data base64-encoded in redirect URL - frontend decodes with parseUserFromUrl()"
  - "Single getOAuthConfig() entry point - easy to extend for Kakao/Naver in Phase 2"
  - ".gitignore negation !.env.local.example allows example file to be committed while .env.local stays blocked"

patterns-established:
  - "OAuth config: getOAuthConfig(provider) returns OAuthConfig with all endpoints and credentials"
  - "CSRF: oauth_state cookie set before redirect, validated and deleted in callback"
  - "Token expiry: Date.now() + (expires_in * 1000) stored as User.tokenExpiry"
  - "Error handling: catch errors, log provider context, redirect to /?error=auth_failed"

requirements-completed: [FR-AUTH-001, FR-SECURITY-001, FR-SECURITY-002, NFR-SECURITY-001]

duration: 3min
completed: "2026-03-25"
---

# Phase 1 Plan 02: OAuth Callback Route Summary

**Google OAuth server-side token exchange via Next.js API route with CSRF state validation, 10s timeouts, and base64-encoded user redirect**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-25T01:16:17Z
- **Completed:** 2026-03-25T01:18:38Z
- **Tasks:** 4
- **Files modified:** 5

## Accomplishments

- OAuth callback route `/api/auth/[provider]/callback` exchanges authorization code for access token server-side (client_secret never exposed to browser)
- CSRF protection via state parameter validated against httpOnly cookie before any token exchange occurs
- Centralized provider config in `oauth-config.ts` ready for Phase 2 Kakao/Naver extensions

## Task Commits

Each task was committed atomically:

1. **Task 1: Create OAuth configuration file** - `edf2206` (feat)
2. **Task 2: Create OAuth callback route handler** - `a0f51db` (feat)
3. **Task 3+4: Create env template and fix gitignore** - `45cca8d` (chore)

## Files Created/Modified

- `src/lib/oauth-config.ts` - OAuthConfig interface, getOAuthConfig() with Google endpoints, buildAuthorizationUrl() helper
- `src/app/api/auth/[provider]/callback/route.ts` - GET handler: state validation, code exchange, user profile fetch, error handling
- `.env.local.example` - Template for NEXT_PUBLIC_GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, NEXTAUTH_SECRET, NEXTAUTH_URL
- `src/types/index.ts` - Updated User interface with provider/accessToken/tokenExpiry fields; added AuthContextType
- `.gitignore` - Added `!.env.local.example` negation to allow example file while blocking .env.local

## Decisions Made

- State validated against httpOnly cookie rather than sessionStorage — server can validate without client involvement
- User data base64-encoded in redirect URL — frontend decodes with parseUserFromUrl() (to be implemented in Plan 01 auth-utils)
- Env var access uses dynamic `process.env[\`${provider.toUpperCase()}_CLIENT_ID\`]` pattern — single implementation handles all future providers

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical Functionality] Updated User type with OAuth fields**
- **Found during:** Task 2 (Create OAuth callback route handler)
- **Issue:** Existing `User` type in `src/types/index.ts` had old shape (`id, name?, email?, image?, favoriteTeam?`) without `provider`, `accessToken`, `tokenExpiry` required by the callback handler
- **Fix:** Updated User interface to match Plan 01's intended definition (aligned with Plan 01 agent's commit e916d40). Also added AuthContextType interface.
- **Files modified:** `src/types/index.ts`
- **Verification:** Callback route compiles against new User type shape without errors
- **Committed in:** `a0f51db` (Task 2 commit)

**2. [Rule 1 - Bug] Fixed Next.js 15 async params pattern in route handler**
- **Found during:** Task 2 (Create OAuth callback route handler)
- **Issue:** Plan spec showed `{ params }: { params: { provider: string } }` but Next.js 15 requires params to be awaited as `Promise<{ provider: string }>`
- **Fix:** Changed params type to `Promise<{ provider: string }>` and added `const { provider } = await params;`
- **Files modified:** `src/app/api/auth/[provider]/callback/route.ts`
- **Verification:** Route handler follows Next.js 15 async params pattern
- **Committed in:** `a0f51db` (Task 2 commit)

**3. [Rule 1 - Bug] Fixed .gitignore blocking .env.local.example**
- **Found during:** Task 3 (Create environment variable template)
- **Issue:** `.gitignore` had `.env*` pattern which also blocked `.env.local.example`, preventing it from being committed to git
- **Fix:** Added `!.env.local.example` and `!.env.example` negation rules to `.gitignore`
- **Files modified:** `.gitignore`
- **Verification:** `git add .env.local.example` succeeds after fix
- **Committed in:** `45cca8d` (Task 3+4 commit)

---

**Total deviations:** 3 auto-fixed (1 missing critical, 2 bugs)
**Impact on plan:** All fixes necessary for correctness and security. No scope creep.

## Issues Encountered

None beyond the auto-fixed deviations above.

## User Setup Required

**External services require manual configuration before testing OAuth flow:**

1. Copy `.env.local.example` to `.env.local`
2. Visit https://console.cloud.google.com/ and create a project
3. Enable "Google+ API" and create OAuth 2.0 Client ID (Web application)
4. Set authorized redirect URI: `http://localhost:3000/api/auth/google/callback`
5. Fill in `NEXT_PUBLIC_GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env.local`
6. Generate `NEXTAUTH_SECRET` with: `openssl rand -base64 32`

## Next Phase Readiness

- OAuth callback route is complete and ready for Plan 03 frontend to call
- `getOAuthConfig()` function available for Plan 03 login page to build authorization URL
- `buildAuthorizationUrl()` helper exported from `src/lib/oauth-config.ts` for frontend use
- User object shape defined — Plan 01 auth-utils `parseUserFromUrl()` should decode base64 user from URL

---
*Phase: 01-authentication-foundation-google-auth*
*Completed: 2026-03-25*

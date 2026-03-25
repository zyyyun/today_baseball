# Phase 1: Integration Testing Checklist

**Date:** 2026-03-25
**Status:** Ready for manual verification

## Build Verification

- [x] TypeScript compilation successful
- [x] All imports resolved
- [x] No build errors or critical warnings
- [x] All 3 API routes created and typed correctly

## Task Completion Summary

### ✅ Task 1: Google OAuth Callback Route
- [x] Set httpOnly access_token cookie (24h expiry)
- [x] Set httpOnly refresh_token cookie (30d expiry) when provided
- [x] Store user_data in temporary non-httpOnly cookie (1min, for hydration)
- [x] Maintain CSRF protection via state parameter validation
- [x] Clear oauth_state cookie after use
- [x] Commit: `67e8f9c`

### ✅ Task 2: Authentication API Routes
- [x] GET /api/auth/user - Returns current user from httpOnly cookie
- [x] POST /api/auth/refresh - Refresh access token using refresh_token
- [x] POST /api/auth/logout - Clear all authentication cookies
- [x] Proper error handling (401 for missing/invalid tokens)
- [x] Commit: `1f2c46d`

### ✅ Task 3: Axios Instance with Token Refresh
- [x] Create axios instance with withCredentials=true
- [x] Implement 401 response interceptor
- [x] Auto-refresh token on 401 via /api/auth/refresh
- [x] Queue concurrent 401 requests to prevent duplicate refreshes
- [x] Redirect to login on refresh failure
- [x] Commit: `5636e01`

### ✅ Task 4: AuthContext Refactoring
- [x] Replace localStorage with /api/auth/user server call
- [x] Use axios instance for automatic credentials
- [x] Implement 3-second timeout for session restoration
- [x] Remove accessToken from User type (stored in httpOnly cookies)
- [x] Add useAuth hook for convenient context access
- [x] Commit: `381fdb5`

### ✅ Task 5: OAuthButton & Auth Utils
- [x] OAuthButton already has proper state parameter generation
- [x] Callback URL verified: `/api/auth/google/callback`
- [x] CSRF protection via state/nonce tokens
- [x] Fixed parseUserFromUrl to remove accessToken requirement
- [x] Commit: `203e842`

### ✅ Task 6: Navbar UI Integration
- [x] Add useAuth hook to Navbar
- [x] Show "로그인" button when not authenticated
- [x] Show user picture + name when authenticated
- [x] Display loading spinner during session restoration
- [x] Integrate LoginModal for authentication
- [x] Integrate ProfileCard dropdown for profile/logout
- [x] Fixed profile-card.tsx to use picture field
- [x] Commit: `3d8b62f`

### ✅ Task 7: Environment Variables
- [x] .env.local.example updated with Google OAuth configuration
- [x] Added security notes about public vs private env vars
- [x] Documented httpOnly cookie approach
- [x] Commit: `4dd6c64`

### ✅ Task 8: Type Safety Fixes
- [x] Fixed User type: changed image → picture field
- [x] Fixed mypage.tsx to use user.picture
- [x] Fixed axios-instance TypeScript issues
- [x] Fixed logout route unused parameter
- [x] Fixed init-db.ts RPC error handling
- [x] Build completed successfully
- [x] Commit: `0b0a361`

## Manual Testing Checklist

### Happy Path: Full Login → Logout Flow

**Prerequisites:**
- Google OAuth credentials configured in `.env.local`
- Development server running: `npm run dev`
- Browser DevTools open (Application → Cookies tab)

**Test Steps:**

1. **Initial Page Load**
   - [ ] Visit http://localhost:3000
   - [ ] Navbar shows "로그인" button
   - [ ] No user information visible
   - [ ] Check cookies: no `access_token`, `refresh_token`, `user_data`

2. **Session Restoration (if previously logged in)**
   - [ ] If fresh session, skip this
   - [ ] If has valid tokens in cookies:
     - [ ] AuthContext calls `/api/auth/user` on mount
     - [ ] Navbar shows user picture + name after loading
     - [ ] Spinner displays briefly during load

3. **Google Login**
   - [ ] Click "로그인" button in Navbar
   - [ ] LoginModal opens with "Google로 로그인" button
   - [ ] Click Google button
   - [ ] Redirected to Google consent screen
   - [ ] After authorization:
     - [ ] Redirected to `/mypage`
     - [ ] DevTools Cookies tab shows:
       - `access_token` (httpOnly=true, Secure=false for localhost, SameSite=Lax)
       - `refresh_token` (httpOnly=true, SameSite=Lax, maxAge=2592000)
       - `user_data` (httpOnly=false, maxAge=60)
     - [ ] Navbar shows user picture + name
     - [ ] MyPage displays user profile

4. **Page Refresh - Session Persistence**
   - [ ] Press F5 to reload
   - [ ] Navbar briefly shows loading spinner
   - [ ] After 1-2 seconds:
     - [ ] User picture + name visible
     - [ ] `/api/auth/user` was called (check Network tab)
     - [ ] No re-login required
   - [ ] cookies still present and unchanged

5. **Token Expiry & Refresh (Optional Advanced Test)**
   - [ ] Delete `access_token` cookie manually (DevTools → Application → Cookies)
   - [ ] Make any API call or navigate to another page
   - [ ] axios interceptor should catch 401
   - [ ] `/api/auth/refresh` called automatically (check Network)
   - [ ] New `access_token` cookie set
   - [ ] Original request retried successfully
   - [ ] User remains logged in (no need to re-authorize)

6. **Logout**
   - [ ] Click user picture in Navbar (shows ProfileCard dropdown)
   - [ ] Click "로그아웃" button
   - [ ] DevTools shows `/api/auth/logout` POST request
   - [ ] After response:
     - [ ] Cookies cleared:
       - [ ] `access_token` deleted
       - [ ] `refresh_token` deleted
       - [ ] `user_data` deleted
       - [ ] `oauth_state` deleted
     - [ ] Navbar shows "로그인" button again
     - [ ] No user information visible

### Error Scenarios

**CSRF Protection Test:**
- [ ] Manually manipulate `oauth_state` cookie to different value
- [ ] In OAuthButton, state parameter will mismatch
- [ ] Callback route checks state vs cookie, rejects with error
- [ ] Browser redirected to `/?error=invalid_state`

**Network Error Handling:**
- [ ] Open DevTools → Network tab
- [ ] Throttle to "Slow 3G"
- [ ] Click login button
- [ ] Notice "로그인 중..." text shows during delay
- [ ] Eventually either succeeds or shows Google error

**Missing Tokens:**
- [ ] Manually delete all auth cookies
- [ ] Visit `/mypage`
- [ ] No user profile shows (not authenticated)
- [ ] Click "로그인" to re-authenticate

### Security Verification

**httpOnly Cookie Security:**
- [ ] In DevTools Console, run: `console.log(document.cookie)`
- [ ] Should NOT show `access_token` or `refresh_token`
- [ ] Only `user_data` and `oauth_state` might appear (non-httpOnly)
- [ ] If tokens appear: **SECURITY ISSUE** - check cookie settings

**Secure Flag (Production Only):**
- [ ] On localhost: Secure=false is acceptable (HTTP)
- [ ] In production: Secure=true (HTTPS only)
- [ ] Check code: `secure: process.env.NODE_ENV === 'production'`

**SameSite Attribute:**
- [ ] DevTools → Application → Cookies
- [ ] Click any auth cookie
- [ ] Check "SameSite" column = "Lax"
- [ ] Lax prevents CSRF in cross-site POST requests

**Credential Inclusion:**
- [ ] DevTools → Network → click any API call
- [ ] Headers tab → Request Headers
- [ ] Check "Cookie" header is present
- [ ] axios withCredentials=true working correctly

### Mobile Responsive Testing

**iPhone/iPad Simulation:**
- [ ] DevTools → Device Toolbar → iPhone 12
- [ ] Reload page
- [ ] Navbar responsive: login button visible
- [ ] LoginModal: should be centered or full-screen
- [ ] ProfileCard: should be accessible (not off-screen)
- [ ] All text readable, buttons clickable

**Android Simulation:**
- [ ] DevTools → Device Toolbar → Pixel 5
- [ ] Same checks as iPhone
- [ ] Google login flow works on mobile

## Known Issues / Deferred

- [ ] Token refresh token rotation not implemented (Phase 2)
- [ ] Token expiry validation against Google not implemented (Phase 1 simplified)
- [ ] Multiple tab synchronization not handled (each tab has separate state)
- [ ] Error toast notifications pending UI implementation

## Files Modified

### New Files Created
- `src/app/api/auth/user/route.ts` - Session validation
- `src/app/api/auth/refresh/route.ts` - Token refresh
- `src/app/api/auth/logout/route.ts` - Logout
- `src/lib/axios-instance.ts` - HTTP client with interceptor
- `.planning/phases/01-google-oauth-5-7/01-TESTING.md` - This file

### Files Modified
- `src/app/api/auth/[provider]/callback/route.ts` - httpOnly cookie storage
- `src/contexts/auth-context.tsx` - localStorage → httpOnly
- `src/components/navbar.tsx` - Auth UI integration
- `src/components/auth/profile-card.tsx` - picture field
- `src/types/index.ts` - User type (image → picture)
- `src/lib/auth-utils.ts` - parseUserFromUrl validation
- `src/lib/oauth-config.ts` - NEXT_PUBLIC env var handling
- `.env.local.example` - Documentation
- `src/lib/init-db.ts` - Fix Supabase RPC error handling

## Build Status

```
✓ Compiled successfully
✓ All routes created (13/13 pages generated)
✓ No TypeScript errors
✓ Only 1 pre-existing warning (records.tsx img tag)
```

## Next Steps (Phase 2+)

1. **Database Integration** - Store user profiles in Supabase
2. **Token Rotation** - Invalidate old refresh tokens
3. **Error Notifications** - Toast UI for login failures
4. **Kakao/Naver OAuth** - Phase 3 multi-provider support
5. **Email/Password Auth** - Phase 2 fallback login
6. **2FA** - Phase 4+ security enhancement

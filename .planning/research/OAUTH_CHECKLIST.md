# OAuth Implementation Checklist

**For:** Adding Google/Kakao/Naver OAuth to KBO fan app
**Scope:** Phase 1 (Google), Phase 2 (Kakao), Phase 3 (Naver)
**Based on:** Pitfalls research (16 failure modes identified)

---

## Phase 1: Google OAuth Implementation

### Pre-Implementation Planning

- [ ] **Decide token storage strategy**
  - [ ] Option A: localStorage (v1 acceptable, plan httpOnly for v1.1)
  - [ ] Option B: Build API proxy with httpOnly cookies now
  - Document decision in PROJECT.md

- [ ] **Plan session management**
  - [ ] Token lifetime: decide on 30min, 1hr, or other
  - [ ] Refresh strategy: force re-auth after expiry (v1) or implement refresh
  - [ ] Auto-logout: timer for shared computer security

- [ ] **Verify redirect URLs needed**
  ```
  - http://localhost:3000/api/auth/callback
  - http://localhost:3000/api/auth/callback/google (if per-provider routing)
  - https://staging.example.com/api/auth/callback
  - https://example.com/api/auth/callback
  ```

### Google OAuth Setup

- [ ] Create Google Cloud project
- [ ] Enable Google Identity API
- [ ] Create OAuth 2.0 credentials (Web application)
- [ ] Add redirect URIs for localhost + staging + prod
- [ ] Copy Client ID and Client Secret
- [ ] Add to `.env.local`:
  ```
  NEXT_PUBLIC_GOOGLE_CLIENT_ID=xxx
  GOOGLE_CLIENT_SECRET=xxx
  NEXT_PUBLIC_AUTH_CALLBACK_URL=http://localhost:3000/api/auth/callback
  ```

### Implementation Tasks

- [ ] **Create auth context + provider**
  - [ ] Define user type (id, email, name, picture, provider)
  - [ ] Create AuthContext with login/logout/user state
  - [ ] Provider wraps app, handles hydration on mount

- [ ] **OAuth initiation endpoint** (`/api/auth/login/google`)
  ```typescript
  - Generate cryptographically random state (crypto.randomBytes(32))
  - Store state in secure cookie (if available) or session
  - Redirect to Google OAuth consent URL
  - Include: client_id, redirect_uri, scope, state, nonce
  ```

- [ ] **OAuth callback handler** (`/api/auth/callback`)
  ```typescript
  - Extract code and state from query params
  - Validate state (compare with stored state)
  - If state mismatch: reject with 403 (CSRF attack)
  - Exchange code for tokens (call Google token endpoint)
  - Verify ID token (check signature, iss, aud, exp)
  - Extract user info from ID token or call userinfo endpoint
  - Create user session (localStorage, context, or session store)
  - Redirect to home page
  ```

- [ ] **Logout endpoint** (`/api/auth/logout`)
  ```typescript
  - Clear user from context
  - Clear tokens from localStorage
  - Clear httpOnly cookies (if using)
  - Revoke refresh token (if applicable)
  - Redirect to login page
  ```

- [ ] **User profile display**
  - [ ] Show logged-in user in header/navbar
  - [ ] Display profile picture, name
  - [ ] Add logout button

### Security Implementation

- [ ] **State parameter validation**
  ```typescript
  // Login:
  const state = crypto.randomBytes(32).toString('hex');
  // Store in secure place (cookie, session)

  // Callback:
  if (storedState !== queryState) {
    throw new Error('CSRF: state mismatch');
  }
  ```

- [ ] **ID token verification**
  ```typescript
  import jwt from 'jsonwebtoken';

  const decoded = jwt.verify(idToken, googlePublicKey, {
    algorithms: ['RS256'],
    issuer: 'https://accounts.google.com',
    audience: GOOGLE_CLIENT_ID,
  });
  ```

- [ ] **Error handling + user messages**
  - [ ] Network error: "Could not reach provider, try again"
  - [ ] Invalid redirect_uri: "OAuth configuration error, contact support"
  - [ ] User denied: "Login cancelled, try again"
  - [ ] Token expired: "Session expired, please log in again"

- [ ] **No hardcoded secrets**
  - [ ] Grep codebase for Client Secret (should only be in env)
  - [ ] Credentials never logged (add to console.log blacklist)
  - [ ] No tokens in localStorage keys (use .auth_token naming)

### Testing Before Phase 1 Launch

- [ ] **Manual OAuth flow**
  - [ ] Start at login page
  - [ ] Click "Sign in with Google"
  - [ ] Consent screen appears (verify correct app name/logo)
  - [ ] Select account and approve
  - [ ] Redirected back to app
  - [ ] User profile visible, logged-in state confirmed

- [ ] **Redirect URL validation**
  - [ ] Test with correct URL: works
  - [ ] Test with wrong port (localhost:3001): fails with clear error
  - [ ] Test with wrong path (callback vs callback/google): fails with clear error
  - [ ] Test in staging: works (uses staging credentials)
  - [ ] Test in production: works (uses prod credentials)

- [ ] **Token expiry**
  - [ ] Log in
  - [ ] Wait for access token to expire (or mock expiry: set clock forward)
  - [ ] Verify: either token refreshes OR user re-auth prompted
  - [ ] Should NOT silently fail or show cryptic error

- [ ] **Logout flow**
  - [ ] Log in as user A
  - [ ] Click logout
  - [ ] Verify: redirected to login page
  - [ ] Verify: user profile gone
  - [ ] Verify: tokens cleared from localStorage
  - [ ] Refresh page: still logged out
  - [ ] Log in as user B: no data from user A visible

- [ ] **Network failure**
  - [ ] Kill Google OAuth endpoint (simulate outage)
  - [ ] Attempt login
  - [ ] Verify: user-friendly error message (not cryptic stack trace)
  - [ ] Message explains "provider unreachable" or similar

- [ ] **Browser console audit**
  - [ ] Open DevTools → Console, log in
  - [ ] Search logs for access_token, id_token, secret
  - [ ] No tokens should appear in logs
  - [ ] localStorage should not contain full tokens (masked OK)

- [ ] **Code review checklist**
  ```
  [ ] State parameter: generated with crypto.randomBytes, validated in callback
  [ ] ID token: signature verified with Google public key
  [ ] Redirect URI: matches provider console config
  [ ] Error handling: all code paths have user-friendly messages
  [ ] No secrets: grep for Client Secret, API Key — should only be in env
  [ ] Tokens not logged: search codebase for logging token values
  [ ] CORS: if frontend/API split, verify headers
  [ ] httpOnly cookies: if using cookies, verified as httpOnly + Secure
  ```

---

## Phase 2: Kakao OAuth Implementation

### Pre-Implementation

- [ ] **Read Kakao OAuth docs specifically**
  - [ ] Verify: email in separate scope (account_email)
  - [ ] Verify: response format (userInfo object structure)
  - [ ] Note: Kakao requires additional permission request for email

- [ ] **Add redirect URLs to Kakao console**
  ```
  http://localhost:3000/api/auth/callback
  https://staging.example.com/api/auth/callback
  https://example.com/api/auth/callback
  ```

### Setup

- [ ] Create Kakao developer account + app
- [ ] Enable Kakao Login product
- [ ] Verify OAuth scopes: `profile account_email`
- [ ] Create test account in Kakao console
- [ ] Copy app key and secret to env

### Implementation

- [ ] **Kakao login button** (alongside Google)
  - [ ] `/api/auth/login/kakao` endpoint

- [ ] **Kakao callback handler**
  - [ ] Exchange code for token
  - [ ] Call userinfo endpoint (Kakao requires separate call)
  - [ ] Handle: email might be null if user denied permission
  - [ ] Parse response:
    ```typescript
    const email = userInfo.kakao_account?.email || null;
    const name = userInfo.properties?.nickname || 'User';
    const picture = userInfo.properties?.profile_image || null;
    ```

- [ ] **Email handling**
  - [ ] If email null: show message "Email access required, please enable in Kakao settings"
  - [ ] If email null: cannot link to existing account, create new
  - [ ] Consider: prompt for email if missing (optional)

- [ ] **Account linking**
  - [ ] On callback, check if email already exists (from Google login)
  - [ ] If found: link Kakao to existing account
  - [ ] If not found: create new account
  - [ ] UI: show "Signing up" vs "Linking account"

### Testing Before Phase 2 Launch

- [ ] **Kakao OAuth flow with real account**
  - [ ] Log in with Kakao test account
  - [ ] Verify: permission request for email shown
  - [ ] Grant: email returned
  - [ ] Deny: email null, app handles gracefully

- [ ] **Account linking**
  - [ ] Scenario: User signed up with Google (email: user@example.com)
  - [ ] Log in with Kakao (same email)
  - [ ] Verify: linked to existing Google account, NOT new account
  - [ ] Verify: profile picture, preferences from Google persist

- [ ] **Email field handling**
  - [ ] Test account WITH email set in Kakao
  - [ ] Test account WITHOUT email (deny permission)
  - [ ] Both should work (error message if email required)

- [ ] **Response parsing**
  - [ ] Log Kakao userInfo object
  - [ ] Verify all expected fields present
  - [ ] Test with account missing optional fields (picture, etc.)

---

## Phase 3: Naver OAuth Implementation

### Pre-Implementation

- [ ] **Read Naver OAuth docs**
  - [ ] Confirm: no refresh token (access token ~20 hrs lifetime)
  - [ ] Confirm: email in response.email, not ID token
  - [ ] Plan: token expiry handling (20-hour re-auth, not refresh)

- [ ] **Add redirect URLs to Naver console**
  ```
  http://localhost:3000/api/auth/callback
  https://staging.example.com/api/auth/callback
  https://example.com/api/auth/callback
  ```

### Setup

- [ ] Create Naver developer account + application
- [ ] Enable Naver Login
- [ ] Verify scopes (typically profile, email)
- [ ] Create test account
- [ ] Copy Client ID and Secret to env

### Implementation

- [ ] **Naver login button**
  - [ ] `/api/auth/login/naver` endpoint

- [ ] **Naver callback handler**
  - [ ] Exchange code for token
  - [ ] Call userinfo endpoint
  - [ ] Parse response:
    ```typescript
    const email = response.response?.email || null;
    const name = response.response?.name || 'User';
    const picture = response.response?.profile_image || null;
    ```

- [ ] **No-refresh-token strategy**
  - [ ] Token lifetime: 20 hours
  - [ ] On token expiry: force re-auth (don't refresh)
  - [ ] Display: "Session expired after 20 hours, please log in again"
  - [ ] Simpler than Google/Kakao (no refresh_token to manage)

- [ ] **Account linking**
  - [ ] Same as Kakao: check email, link if exists, create if new

### Testing Before Phase 3 Launch

- [ ] **Naver OAuth flow**
  - [ ] Log in with Naver test account
  - [ ] Verify: consent screen appears
  - [ ] Verify: redirected back to app, logged in

- [ ] **Token lifetime**
  - [ ] Log in with Naver account
  - [ ] Wait 20 hours (or mock clock forward)
  - [ ] Verify: app shows "session expired" message
  - [ ] Force re-auth: works

- [ ] **Account linking with existing users**
  - [ ] Scenario: User signed up with Google (user@example.com)
  - [ ] Log in with Naver (same email)
  - [ ] Verify: linked to Google account

- [ ] **Email field location**
  - [ ] Log in, inspect userInfo response
  - [ ] Verify email at: response.response.email
  - [ ] Handle: email might be null

---

## Multi-Provider Testing (All Phases)

- [ ] **Log in/out cycle with all 3 providers**
  - [ ] Log in with Google → verify logged in
  - [ ] Log out → verify logged out
  - [ ] Log in with Kakao → verify logged in
  - [ ] Log out → verify logged out
  - [ ] Log in with Naver → verify logged in
  - [ ] Log out → verify logged out

- [ ] **Account linking across all 3**
  - [ ] User with Google account (user@example.com)
  - [ ] Log in with Kakao (same email) → linked
  - [ ] Log in with Naver (same email) → linked
  - [ ] Verify: one account, three linked providers
  - [ ] Logout with any provider → stays logged out
  - [ ] Login with different provider → same account

- [ ] **User data consistency**
  - [ ] Preferences (favorite team) stored with account
  - [ ] After linking providers: preferences accessible from any login
  - [ ] Profile picture/name from original provider (don't overwrite)

- [ ] **Load testing with all 3 providers**
  - [ ] Simulate 100 concurrent logins (10 per provider)
  - [ ] Verify: no provider quota exceeded
  - [ ] Verify: no rate limiting errors
  - [ ] Verify: all logins complete successfully

- [ ] **Error recovery across providers**
  - [ ] One provider down (simulate): others still work
  - [ ] Provider quota hit: graceful error message
  - [ ] Network timeout: retry logic works

---

## Security Audit (Before Production)

- [ ] **Penetration testing**
  - [ ] Attempt CSRF: forge OAuth state, verify rejected
  - [ ] Attempt token forgery: modify JWT, verify rejected
  - [ ] Attempt redirect manipulation: try different redirect_uri, verify rejected
  - [ ] Attempt email spoofing: can attacker claim another user's email?

- [ ] **Dependency audit**
  ```
  npm audit
  npm audit fix
  ```

- [ ] **Secrets audit**
  ```
  grep -r "GOOGLE_CLIENT_SECRET" src/
  grep -r "KAKAO_CLIENT_SECRET" src/
  grep -r "NAVER_CLIENT_SECRET" src/
  # Should only appear in .env files, never in code
  ```

- [ ] **localStorage audit**
  - [ ] No tokens stored unencrypted
  - [ ] Sensitive fields (email, ID) OK
  - [ ] Plan upgrade to httpOnly for v1.1

---

## Documentation (Required)

- [ ] **README: OAuth Setup Instructions**
  - [ ] Steps to create credentials for each provider
  - [ ] Environment variables needed
  - [ ] How to test locally

- [ ] **ARCHITECTURE.md: OAuth Flow Diagram**
  - [ ] User clicks login → redirected to provider → consent → callback → app
  - [ ] Token storage strategy
  - [ ] Refresh strategy (if applicable)

- [ ] **SECURITY.md: Known Limitations (v1)**
  - [ ] Tokens in localStorage (not httpOnly)
  - [ ] No email verification
  - [ ] No session invalidation ("logout everywhere")
  - [ ] Plan for v1.1 fixes

- [ ] **CHANGELOG**
  - [ ] After each phase: list what providers now supported

---

## Post-Launch Monitoring (Production)

- [ ] **Metrics to track**
  - [ ] Login success rate per provider
  - [ ] Average time to complete OAuth flow
  - [ ] Error rates by provider
  - [ ] User feedback: "couldn't log in" reports

- [ ] **Alerts to set up**
  - [ ] Login endpoint 5xx errors
  - [ ] Provider response time > 5 seconds
  - [ ] More than 10% login failures in 5 minutes
  - [ ] OAuth quota approaching (if available from provider)

- [ ] **Logging (no tokens!)**
  - [ ] Log: user email on successful login
  - [ ] Log: provider used (Google/Kakao/Naver)
  - [ ] Log: error type on failure (provider down, network, invalid state, etc.)
  - [ ] Do NOT log: access tokens, refresh tokens, secrets

---

## Rollback Plan (If OAuth Fails)

- [ ] **If Phase 1 (Google) fails in production:**
  - [ ] Disable Google login button
  - [ ] Redirect users to localStorage login (if exists)
  - [ ] Revert commits, investigate
  - [ ] Deploy fix after full testing

- [ ] **If Phase 2 or 3 fails:**
  - [ ] Disable new provider login
  - [ ] Users can still log in with existing providers
  - [ ] No data loss (all user data tied to email, not provider)

---

## Timeline Estimate

- **Phase 1 (Google):** 5-7 days
  - Setup: 1 day
  - Implementation: 2 days
  - Testing: 1-2 days
  - Code review + fixes: 1-2 days

- **Phase 2 (Kakao):** 3-4 days
  - Mostly reuse Phase 1 patterns
  - Account linking adds complexity

- **Phase 3 (Naver):** 2-3 days
  - Simplest (no refresh tokens)
  - Reuse existing patterns

- **Total:** ~10-14 days for all three providers

---

## Success Criteria

- [ ] All three OAuth flows (Google, Kakao, Naver) working end-to-end
- [ ] State parameter validated (CSRF protection)
- [ ] Token expiry handled gracefully
- [ ] Account linking working (user with multiple providers = one account)
- [ ] Logout properly clears session
- [ ] Comprehensive tests (manual + automated)
- [ ] Zero security vulnerabilities in code review
- [ ] User testing: 5+ real users able to log in with each provider
- [ ] Monitoring/alerting set up before production
- [ ] Documentation complete (setup, architecture, known limitations)


# OAuth/Authentication Domain Pitfalls

**Domain:** Adding OAuth 2.0 social login (Google, Kakao, Naver) to Next.js fan app
**Researched:** 2026-03-25
**Confidence:** HIGH (based on OAuth 2.0 standards, established security practices, known Next.js patterns)

---

## CRITICAL PITFALLS

### Pitfall 1: Token Expiry Without Refresh Strategy

**What goes wrong:**
- Access tokens expire (typically 1 hour for Google, varies for Kakao/Naver)
- App assumes token is valid indefinitely
- User session becomes silently invalid without clear error handling
- Stale token causes API calls to fail with 401 errors on random operations

**Why it happens:**
- Initial OAuth implementation focuses on getting user logged in, not managing token lifecycle
- Refresh tokens are complex to store/implement securely in browser
- Easy to skip token expiry handling in proof-of-concept code
- React Context + localStorage approach doesn't have built-in token rotation

**Consequences:**
- Users experience sudden logouts with cryptic error messages
- Features that hit external APIs (YouTube, KBO data) fail intermittently
- App becomes unreliable after ~1 hour of use during peak times

**Prevention:**
- Store both access token AND refresh token (encrypted in httpOnly cookies, not localStorage)
- Implement token refresh before expiry (check exp claim 5 min before actual expiry)
- Create middleware to intercept API failures and auto-refresh if 401 detected
- Clear error messages: "Session expired, please log in again" vs silent failures
- For v1 (localStorage only): Set conservative session TTL (15-30 min), force re-auth

**Detection:**
- Users report "logged out randomly" or "features stop working after using app for 1 hour"
- Logs show 401 errors on normally-valid operations
- Support tickets spike during peak usage times (when token refresh would be most likely)

**Phase to address:** Phase 1 (Implementation), must verify before launch
- Token expiry handling non-negotiable for production
- For v1 with localStorage: accept re-auth as user experience, but don't make it silent

---

### Pitfall 2: Redirect URL Mismatch / Misconfiguration

**What goes wrong:**
- Localhost:3000 configured in provider console, but app runs on localhost:3001
- Staging URL differs from console config → OAuth flow breaks
- HTTPS required by provider but http://localhost accepted during dev
- Path mismatch: registered `/api/auth/callback` but app uses `/api/auth/callback/google`
- Mobile redirect after OAuth uses wrong domain (production vs staging)

**Why it happens:**
- Each OAuth provider (Google, Kakao, Naver) strictly validates redirect URIs for security
- Dev environment configs don't match deployment environment
- Copy-paste errors in console setup vs env variables
- Multiple environments (dev, staging, prod) each need separate provider configurations
- Mobile app testing uses different base URL than web

**Consequences:**
- OAuth consent screen shows, user clicks approve, redirect fails with "Invalid redirect_uri"
- Users cannot complete login at all
- Silent auth failures hard to diagnose (redirect happens server-side)

**Prevention:**
- Document ALL redirect URLs needed before starting implementation:
  - http://localhost:3000/api/auth/callback
  - http://localhost:3000/api/auth/callback/google (if per-provider)
  - https://staging.example.com/api/auth/callback
  - https://example.com/api/auth/callback
  - Per each provider (Kakao, Naver, Google)
- Automate redirect URL validation in setup script
- Use environment variables for all OAuth settings, validate on app startup
- For mobile: document exact redirect scheme (kakao://oauth, naver://oauth, etc.)
- Test each provider's redirect flow in every environment before launch

**Detection:**
- OAuth consent screen appears but silently fails after user approves
- Error message contains "redirect_uri_mismatch" or "Invalid redirect_uri"
- Works on localhost but fails on staging/production
- Works on web but fails on mobile (if mobile app planned later)

**Phase to address:** Phase 1, must test per environment before deploying
- Set up staging environment with correct provider credentials before Phase 1 ends

---

### Pitfall 3: State Parameter Missing or Not Validated (CSRF Vulnerability)

**What goes wrong:**
- App omits `state` parameter during OAuth initiation
- `state` is generated but never validated after redirect
- Attacker crafts malicious OAuth flow: user lands on phishing page, approves OAuth, gets redirected to app
- CSRF attack: attacker triggers OAuth flow from their site, user's browser hits your callback with attacker's code
- Token becomes associated with attacker's account, user logs in as attacker

**Why it happens:**
- `state` seems optional (it's recommended, not strictly required by OAuth 2.0)
- Appears as security overhead in simple implementations
- Tutorials often skip it for brevity
- Browser session validation feels sufficient (it's not, against CSRF)

**Consequences:**
- High-severity security vulnerability: account takeover possible
- Users accidentally log in as wrong account (attacker-controlled)
- Regulatory/compliance issues (if handling user data)

**Prevention:**
- ALWAYS generate cryptographically random `state` (use `crypto.randomBytes(32)`)
- Store `state` in secure, httpOnly cookie for duration of OAuth flow
- Validate `state` parameter in callback handler before processing code
- Use established auth libraries (Auth.js, NextAuth, etc.) that handle this automatically
- For manual implementation: unit test state validation in callback handler

**Detection:**
- Code review: check callback handler validates state parameter
- Security audit: test CSRF by initiating flow from external site

**Phase to address:** Phase 1 (Implementation), must be in place before any OAuth endpoint goes live
- Non-negotiable security requirement

---

### Pitfall 4: Storing Sensitive Data in localStorage / Client-Side Exposure

**What goes wrong:**
- Access tokens stored in localStorage (readable by any JavaScript)
- Refresh tokens stored in localStorage (exposed to XSS attacks)
- User ID or email stored unencrypted in localStorage
- Any JavaScript vulnerability (dependency injection, library compromise) exposes all tokens
- Tokens visible in browser DevTools → easily copied by malicious actors in shared computer

**Why it happens:**
- localStorage is convenient and persists across page reloads
- React Context hydration issue: tokens must be rehydrated on page load
- No backend means no secure place to store tokens
- Projects with "no backend" assume client-side storage is OK

**Consequences:**
- XSS attack leads to full account compromise (attacker has access token)
- Malicious library dependency steals all user tokens
- Anyone with physical access or browser history can see tokens
- Compliance violations (GDPR, HIPAA if handling sensitive data)

**Prevention:**
- Use httpOnly, Secure cookies for tokens (not readable by JavaScript)
- Implement API route as proxy: frontend → Next.js server → external API
  - Frontend never sees raw tokens, server handles authentication
  - Next.js server stores tokens in httpOnly cookies
- For v1 with localStorage only: Accept lower security, document the risk
  - Explicitly document: "Not suitable for production, v1 only"
  - Use short token lifetimes (15-30 min) to limit exposure window
  - Clear tokens on logout
- Session-based approach: Store session ID in httpOnly cookie, server validates

**Detection:**
- Open DevTools → Application → localStorage, see tokens
- Network tab shows Authorization header with raw token
- Dependency audit finds unused packages with suspicious activity

**Phase to address:** Phase 1 (Implementation)
- If using localStorage (project constraint), must document and plan mitigation for v1.1
- httpOnly cookie requirement for production

---

### Pitfall 5: Provider Account Linking Without Deduplication

**What goes wrong:**
- User signs up with Google (email: user@example.com)
- Same user signs up with Kakao (same email: user@example.com)
- App creates two separate user accounts instead of linking
- User doesn't realize they have two accounts
- Favorites, preferences stored in one account, inaccessible from other
- User support issues: "Why don't I have my saved teams on this login?"

**Why it happens:**
- Initial implementation focuses on single provider
- When adding second provider, email matching isn't implemented
- Assumption: users will remember to use same provider
- No UI to detect "this email already exists" before creating new account

**Consequences:**
- Fragmented user accounts
- Lost user data (preferences, favorites) per account
- Poor user experience: login works but data missing
- Support burden: user confusion about account state

**Prevention:**
- BEFORE Phase 1: Decide: link accounts or keep separate?
  - Linking (recommended): user should have one account across providers
  - Separate: users can have one account per provider (simpler, less user-friendly)
- If linking: on each OAuth callback, query user by email first
  - If found: link provider to existing account
  - If not found: create new account
- Add UI to show "Sign up" vs "Link account" flow
- For v1 (localStorage): accept separate accounts, plan linking for v1.1
- Send email confirmation on first login to prevent account takeover via email tricks

**Detection:**
- User reports: "Same email, two accounts"
- Database/localStorage inspection: duplicate emails
- User logs in from different provider, expected data missing

**Phase to address:** Phase 1 (Planning), Phase 2 (Implementation)
- Phase 1: Decide linking strategy
- Phase 2: Implement detection/linking before adding second provider

---

### Pitfall 6: Missing Provider Quota / Rate Limiting Handling

**What goes wrong:**
- Google OAuth allows 100M tokens/month per project, after which login fails
- Kakao/Naver have request rate limits (typically 100 req/sec or quota limits)
- App doesn't handle provider rejecting OAuth request due to quota
- During high-traffic period (KBO finals), login endpoint starts failing silently
- Users cannot log in, app shows generic error or hangs

**Why it happens:**
- Provider quotas documented in fine print, easy to miss
- Load testing assumes simple auth, doesn't stress-test OAuth provider
- Quotas increase with time / usage tier, implementation assumes fixed limits
- Multiple apps sharing same credentials (dev, staging, prod under same API key)

**Consequences:**
- Login entirely broken during peak usage (playoffs, finals)
- No graceful degradation: app hangs or shows cryptic errors
- Requires manual intervention (increase quota) to recover
- Users abandon app during critical events

**Prevention:**
- Document provider quotas for Google, Kakao, Naver:
  - Google: 100M tokens/month (verify your limits in console)
  - Kakao: 100 req/sec (verify your tier in dashboard)
  - Naver: Check specific limits in developer console
- Estimate monthly auth requests: (daily active users) * (logins/day)
  - For fan app: assume 1 login every 2-3 days = ~1000 DAU → ~500-1000 auth requests/day
  - With refresh token flow: multiplier effect (multiple refreshes per session)
- Monitor provider responses for rate limiting headers:
  - Retry-After, X-RateLimit-* headers
  - Implement exponential backoff
- Set up provider quota alerts (if available in console)
- Use separate API credentials per environment (dev, staging, prod)
- For v1: Plan to scale credentials/quota as user base grows

**Detection:**
- Load testing: simulate 100+ concurrent logins
- Monitor logs for provider errors (429, quota exceeded, etc.)
- Check OAuth provider console for quota warnings
- During high-traffic event, users report "login doesn't work"

**Phase to address:** Phase 1 (Planning), Phase 2 (Monitoring)
- Phase 1: Estimate quota, verify providers won't hit limits
- Phase 2: Implement monitoring and quota alerts

---

### Pitfall 7: Kakao/Naver Email Not Always Returned / Permission Gaps

**What goes wrong:**
- Google OAuth guarantees email in ID token
- Kakao and Naver: email is in a separate scope, not in ID token
- App assumes `userInfo.email` exists, crashes when it's `null` or missing
- User approves login, OAuth returns profile but no email
- App can't identify unique user (email is primary key for linking)

**Why it happens:**
- OAuth 2.0 design: providers return minimal claims by default
- Kakao requires explicit `account_email` scope
- Naver returns email in response object but not always in ID token
- Documentation differs between providers
- Copy-pasting Google OAuth code doesn't work for Kakao/Naver

**Consequences:**
- App crashes on `.email` property access (null reference)
- Users cannot log in with Kakao/Naver even though flow completes
- Intermittent failures (some accounts have email, some don't)

**Prevention:**
- BEFORE Phase 1: Read Kakao/Naver OAuth documentation specifically
  - Kakao: Requires `account_email` scope + additional permission request
  - Naver: Email in userinfo endpoint, not ID token
  - Google: Email typically in ID token, but verify
- Add null checks for every provider field:
  ```typescript
  const email = userInfo.email || userInfo.kakao_account?.email || null;
  if (!email) {
    throw new Error('Email not available. User must grant email permission.');
  }
  ```
- Request explicit scopes from each provider:
  - Google: `openid profile email`
  - Kakao: `profile account_email`
  - Naver: `profile email`
- Test with multiple test accounts per provider to catch missing fields
- Show clear error message if required data missing

**Detection:**
- Manual testing: log in with each provider, inspect returned claims
- Code review: check null-safety of all provider fields
- Logs show null reference errors on certain user logins

**Phase to address:** Phase 1 (Implementation)
- Must test with real provider accounts before launch
- Scope requirements per provider set before implementation

---

### Pitfall 8: CORS Misconfiguration Between Frontend and Auth API

**What goes wrong:**
- Frontend on `example.com`, auth API on `api.example.com`
- CORS headers missing: browser blocks request
- Credentials (cookies with tokens) not sent across domains
- App shows "No 'Access-Control-Allow-Origin' header" error
- Authentication API works on Postman but fails in browser

**Why it happens:**
- Same-origin policy enforced by browsers
- Auth endpoint doesn't set CORS headers (common in tutorials using fetch)
- Credentials require explicit `credentials: 'include'` + server-side header
- Multiple domain setup (API separate from frontend) not tested locally

**Consequences:**
- OAuth callback handler receives code but can't send to frontend
- Silent failure: user approves login, redirect happens, nothing occurs
- Looks like auth is broken, actually just CORS misconfiguration

**Prevention:**
- If using localhost during dev: ensure frontend and API on same port (Next.js handles this)
- If split frontend/API: enable CORS in auth API route:
  ```typescript
  // next.js api/auth/callback/[provider].ts
  res.setHeader('Access-Control-Allow-Origin', process.env.FRONTEND_URL);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  ```
- Include credentials in fetch:
  ```typescript
  fetch(url, { credentials: 'include', ... })
  ```
- Test CORS in staging environment before production
- For Next.js (all-in-one): leverage Next.js API routes in same origin (avoids CORS)

**Detection:**
- Browser console error: "Access-Control-Allow-Origin header is missing"
- Network tab shows request blocked, response from auth API
- Works via curl/Postman, fails in browser

**Phase to address:** Phase 1 (Testing)
- Must test across domain boundaries in staging
- For fan app: use Next.js API routes to keep auth local

---

### Pitfall 9: Session Not Cleared on Logout / Token Lingering

**What goes wrong:**
- User clicks logout, token removed from localStorage/context
- Refresh token still valid on server
- User navigates away, cookies still contain session ID
- User comes back (or shared computer): app auto-logs-in using refresh token
- Private user data (favorites, team preferences) visible to next user

**Why it happens:**
- Logout only clears frontend state, not backend session
- Refresh token stored server-side without expiry cleanup
- No session invalidation endpoint called
- Assumption: clearing localStorage is sufficient logout

**Consequences:**
- Shared computer security issue: next user sees previous user's data
- User thinks they logged out but session still valid
- Privacy breach if used in public settings (cybercafe, library)

**Prevention:**
- Logout must call dedicated API endpoint: `/api/auth/logout`
  - Clears tokens from frontend (localStorage/context)
  - Invalidates refresh token on backend
  - Clears httpOnly cookies
- Backend endpoint must:
  - Query user from session/token
  - Delete refresh token from database/store
  - Clear session cookie
  - Return 200 OK
- Frontend: after logout API call succeeds, redirect to login page
- For v1 with localStorage: delete all auth-related localStorage keys on logout
- Add auto-logout after inactivity (e.g., 30 min) to protect shared computers

**Detection:**
- Logout, close browser, reopen → still logged in
- Backend: check refresh token store, old tokens still present
- Shared computer test: after logout, check if next user sees previous user's data

**Phase to address:** Phase 1 (Implementation)
- Logout handling must be comprehensive before launch

---

### Pitfall 10: Not Validating ID Token / Trust Unverified Claims

**What goes wrong:**
- App receives ID token from provider, uses claims without verification
- Attacker intercepts request, modifies JWT before app reads it
- ID token signature not checked
- Claims used directly: `const userId = idToken.sub` without validation
- User ID spoofed: attacker changes sub claim in token, app trusts it

**Why it happens:**
- OAuth 2.0 standard says to verify ID token signature
- Verification requires provider's public key and JWT library
- Tutorials often skip verification for brevity
- Misconception: "provider sent it, so it's safe"

**Consequences:**
- Account impersonation: attacker forges token claiming to be another user
- Data theft: attacker reads other users' data (favorites, preferences)
- Privilege escalation: if roles in token, attacker elevates privileges

**Prevention:**
- Always verify ID token signature using provider's public key
- Use JWT library with verification built-in:
  ```typescript
  import jwt from 'jsonwebtoken';
  const decoded = jwt.verify(idToken, publicKey, { algorithms: ['RS256'] });
  ```
- For Next.js: use established auth libraries (NextAuth.js, Auth0, etc.) that verify automatically
- Never use `jwt.decode()` (decodes without verification)
- Verify token claims:
  - `iss` (issuer): matches provider
  - `aud` (audience): matches your client ID
  - `exp`: not expired
  - `iat`: issued recently (within a few minutes)

**Detection:**
- Code review: search for `jwt.decode` (red flag without verification)
- Unit test: modify JWT, verify it's rejected
- Security audit: attempt to forge token, app should reject it

**Phase to address:** Phase 1 (Implementation)
- Use libraries that verify by default (NextAuth, Auth0)
- If manual: require code review before merge

---

## MODERATE PITFALLS

### Pitfall 11: Not Handling Edge Cases in Provider Responses

**What goes wrong:**
- User profile picture URL not returned by provider
- Some fields optional (middle name, phone) but app assumes required
- Provider API changes format mid-year (happened before)
- Kakao returns Korean name, but app assumes ASCII
- User object has unexpected nested structure

**Why it happens:**
- Initial testing with happy-path user accounts
- No null-safety checks for optional fields
- Provider APIs evolve, backward compatibility not guaranteed

**Consequences:**
- App crashes on edge cases
- Features break after provider updates
- Users with incomplete profiles can't log in

**Prevention:**
- Define expected user schema, mark fields required vs optional
- Test with various user profiles (missing picture, missing middle name, etc.)
- Handle gracefully: `picture: userInfo.picture || DEFAULT_AVATAR`
- Monitor provider changelogs and deprecations

**Detection:**
- Testing with different provider accounts
- Crash logs show "Cannot read property X of undefined"

**Phase to address:** Phase 2 (Testing with real user data)

---

### Pitfall 12: Mixing OAuth Scopes and Permissions Incorrectly

**What goes wrong:**
- Requesting excessive scopes: users see scary permission prompt
- User denies permission: app doesn't handle gracefully
- Scope names differ between providers (Google `email` vs Kakao `account_email`)
- Permission prompt shown multiple times (scope drift)

**Why it happens:**
- Copy-pasting scope lists without understanding
- Requesting "all available scopes" to future-proof
- Forgetting each provider has different scope naming

**Consequences:**
- Users scared off by excessive permissions
- App breaks when user denies optional permissions
- Repeated permission prompts irritate users

**Prevention:**
- Request only scopes needed for MVP:
  - `profile, email` minimum
  - Defer others to v2
- Show users why each permission is needed (transparency)
- Handle denied permissions gracefully: show error, don't crash
- Document scopes per provider in code comments

**Detection:**
- User testing: see permission prompt, users react negatively
- Code review: audit all requested scopes

**Phase to address:** Phase 1 (Planning), Phase 2 (Testing)

---

### Pitfall 13: Not Verifying Email Ownership on First Login

**What goes wrong:**
- User provides wrong email during OAuth signup
- Account created with email they don't own
- Attacker signs up with victim's email via Kakao OAuth
- Later: legitimate user can't sign up, email "already taken"

**Why it happens:**
- OAuth guarantees email is from the provider's verified user
- But user's email at provider might be incorrect
- Confusion between provider's email validation and app's ownership

**Consequences:**
- Email-based features fail (password reset, notifications)
- Multiple accounts with same email (if not deduplicated)
- User support burden

**Prevention:**
- For email-critical apps: send confirmation email
  - User logs in, gets redirect to "Confirm email" page
  - Confirmation link sent to email
  - Only after confirmation: account fully active
- For v1 fan app (non-critical email): accept risk, defer to v1.1
- Log all email addresses, monitor for suspicion (same email, multiple providers)

**Detection:**
- User reports: "Email reset not working, I don't own that email"
- Logs show multiple accounts with same email

**Phase to address:** Phase 2 (if email-critical features planned)

---

## MINOR PITFALLS

### Pitfall 14: Not Handling Network Errors in OAuth Flow

**What goes wrong:**
- Network timeout during token exchange → user sees nothing
- Provider unreachable during peak traffic → silent failure
- User loses connection mid-OAuth → stuck in partial login state

**Prevention:**
- Add timeouts to OAuth requests (5-10 sec)
- Show clear error messages: "Could not connect to provider, try again"
- Log errors for debugging
- Implement retry logic with exponential backoff

---

### Pitfall 15: Insufficient Testing Across Providers and Environments

**What goes wrong:**
- OAuth works with Google, but not Kakao (different response format)
- Works on localhost, fails on staging
- Works on web, broken path on mobile (if added later)

**Prevention:**
- Test with all three providers (Google, Kakao, Naver) before launch
- Test in each environment (dev, staging, prod) with real credentials
- Create test users per provider
- Automated tests: mock provider responses, verify handling

---

### Pitfall 16: Logging Sensitive Auth Data / Accidental Token Exposure

**What goes wrong:**
- Debug logs include full token in console
- Error messages expose refresh tokens
- Logs sent to third-party service with tokens visible

**Prevention:**
- Never log tokens (access, refresh, ID)
- Mask tokens in logs: `token: token.substring(0, 10) + '...'`
- Use structured logging with field masking
- Audit logs before deploying

---

## PROVIDER-SPECIFIC PITFALLS

### Kakao OAuth Specifics

**Pitfall:** Email requires separate permission, not in ID token by default
- **Fix:** Add `account_email` scope + request additional permissions

**Pitfall:** User withdrawal is not automatic (Kakao keeps account unless deleted in console)
- **Fix:** After user logout, call Kakao withdrawal API if implementing deletion

### Naver OAuth Specifics

**Pitfall:** Naver doesn't issue refresh tokens (access token valid for ~20 hrs only)
- **Fix:** Re-auth after 20 hrs instead of refresh

**Pitfall:** Email in `response.email`, not standard ID token location
- **Fix:** Read documentation, adjust parsing

### Google OAuth Specifics

**Pitfall:** Google ID token includes `nonce` for PKCE, required in certain flows
- **Fix:** Verify your flow type (server-side vs implicit)

---

## PHASE-SPECIFIC WARNINGS

| Phase / Topic | Likely Pitfall | Mitigation |
|---------------|---------------|-----------|
| Phase 1: Add Google OAuth | State parameter missing | Use NextAuth.js or explicit validation |
| Phase 1: Token storage | localStorage exposure | Accept v1 risk, document, plan httpOnly for v1.1 |
| Phase 1: Logout | Session lingering | Implement `/api/auth/logout` endpoint |
| Phase 2: Add Kakao/Naver | Email handling | Verify email scope + nullable email fields |
| Phase 2: Email features (reset) | Unverified email ownership | Defer to v1.1 or accept risk |
| Ongoing: Load testing | Provider quota hit | Estimate requests, test high load |
| Ongoing: Production | CORS issues | Test in staging with split domains |

---

## SUMMARY

**Most Critical for This Project:**
1. **Token Expiry** — Users logged out after 1 hour, confusing UX
2. **Redirect URL Mismatch** — Login completely broken if misconfigured
3. **State Parameter (CSRF)** — Security vulnerability, account takeover possible
4. **localStorage Security** — Tokens exposed to XSS, plan upgrade to httpOnly

**Provider-Specific Watch:**
- Kakao: email not in ID token, requires scope + permission
- Naver: no refresh tokens (20-hr reauth)
- Google: most documented, fewer surprises

**Tests Before Launch:**
- Redirect URL working in all environments
- State parameter validated in callback
- Token expiry handled (even if just logout message for v1)
- All three providers tested with real test accounts
- Logout properly clears tokens + sessions

---

## Sources

- OAuth 2.0 Authorization Framework (RFC 6749)
- OAuth 2.0 Security Best Practices (RFC 8252)
- OWASP OAuth/OIDC Cheat Sheet
- Kakao OAuth Documentation
- Naver OAuth Documentation
- Google Identity OAuth 2.0 Documentation
- Next.js Authentication Best Practices
- Common OAuth vulnerabilities from real-world audits
